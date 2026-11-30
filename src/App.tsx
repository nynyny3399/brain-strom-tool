import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Dices,
  Lock,
  Shuffle,
  Sprout,
  Undo2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import {
  ALL_SLOT_DEFINITIONS,
  CORE_ENGINES,
  CURATED_STYLE_PRESETS,
  GAME_MECHANICS_SLOTS,
  GAME_SUBMODE_META,
  IMAGE_TOOL_META,
  INTERACTION_MODE_META,
  MEDIA_MODE_META,
  SLOT_DEFINITION_MAP,
  UNBLOCK_CATEGORY_META,
  UNBLOCK_CONSTRAINT_SLOT,
  UNBLOCK_EXTRA_SLOT_OPTIONS,
  VISUAL_STYLE_POOLS,
  WILDCARD_FUSION_META,
  WILDCARD_SLOT,
} from './data/engines';
import {
  AllSlotsState,
  CuratedStylePreset,
  EngineId,
  GameSubMode,
  HistorySnapshot,
  ImageToolTarget,
  InteractionMode,
  MediaMode,
  ShortPromptLangMode,
  ShortPromptStyleMode,
  SlotKey,
  SlotState,
  UiSlotKey,
  UnblockCategory,
  VisualStylePoolKey,
  WildcardFusionMode,
  WordbankData,
  WordbankEntry,
  WorkbenchMode,
} from './types/foundry';
import { ShuffleBagManager } from './utils/shuffleBag';
import {
  countTotalEntries,
  getEntryEn,
  getEntryNote,
  getEntryZh,
  loadWordbankWithMeta,
  resetWordbankStorage,
  saveWordbank,
} from './utils/wordbankStorage';
import { compileProtocolPrompt } from './utils/promptCompiler';
import { compileShortImagePrompt } from './utils/shortPromptCompiler';
import { SlotCard } from './components/SlotCard';
import { PromptPreviewPanel } from './components/PromptPreviewPanel';
import { WordbankModal } from './components/WordbankModal';

const MAX_UNDO_STEPS = 15;

interface StylePoolCandidate {
  entry: WordbankEntry;
  poolKey: VisualStylePoolKey;
}

function drawFromSingleSlot(
  bag: ShuffleBagManager,
  wordbank: WordbankData,
  key: SlotKey,
  excludeZh?: string
): SlotState {
  const pool = wordbank[key] ?? [];
  const picked = bag.draw(key, pool, (item) => getEntryZh(item), excludeZh);
  if (!picked) {
    return { value: '', locked: false, isEdited: false };
  }
  return {
    value: getEntryZh(picked),
    en: getEntryEn(picked),
    note: getEntryNote(picked),
    locked: false,
    isEdited: false,
    sourcePoolKey: key,
  };
}

function drawFromVisualStylePools(
  bag: ShuffleBagManager,
  wordbank: WordbankData,
  activePools: VisualStylePoolKey[],
  excludeZh?: string
): SlotState {
  const poolsToUse: VisualStylePoolKey[] =
    activePools.length > 0 ? activePools : ['av_style_2d'];
  const combined: StylePoolCandidate[] = [];
  for (const poolKey of poolsToUse) {
    const list = wordbank[poolKey] ?? [];
    for (const entry of list) {
      combined.push({ entry, poolKey });
    }
  }
  const bagKey = `av_visual_style:${[...poolsToUse].sort().join(',')}`;
  const picked = bag.draw(
    bagKey,
    combined,
    (item) => getEntryZh(item.entry),
    excludeZh
  );
  if (!picked) {
    return { value: '', locked: false, isEdited: false };
  }
  return {
    value: getEntryZh(picked.entry),
    en: getEntryEn(picked.entry),
    note: getEntryNote(picked.entry),
    locked: false,
    isEdited: false,
    sourcePoolKey: picked.poolKey,
  };
}

function createInitialSlots(
  bag: ShuffleBagManager,
  wordbank: WordbankData,
  activeStylePools: VisualStylePoolKey[]
): AllSlotsState {
  const state = {} as AllSlotsState;
  for (const def of ALL_SLOT_DEFINITIONS) {
    state[def.key] = drawFromSingleSlot(bag, wordbank, def.key);
  }
  state.av_visual_style = drawFromVisualStylePools(
    bag,
    wordbank,
    activeStylePools
  );
  return state;
}

function cloneSlotsState(slots: AllSlotsState): AllSlotsState {
  const copy = {} as AllSlotsState;
  for (const key of Object.keys(slots) as UiSlotKey[]) {
    copy[key] = { ...slots[key] };
  }
  return copy;
}

export default function App() {
  const bagRef = useRef<ShuffleBagManager>(new ShuffleBagManager());

  const initialLoad = useMemo(() => loadWordbankWithMeta(), []);
  const [wordbank, setWordbank] = useState<WordbankData>(initialLoad.wordbank);
  const [migrationBanner, setMigrationBanner] = useState<string | null>(
    initialLoad.migratedFromV1
      ? `已從 V1 詞庫安全升級至 V2.1${
          initialLoad.preservedCustomCount > 0
            ? `，並完整保留你先前自訂的 ${initialLoad.preservedCustomCount} 筆詞條`
            : ''
        }！`
      : null
  );

  // 頂部雙工作台切換
  const [workbenchMode, setWorkbenchMode] = useState<WorkbenchMode>('genesis');

  // 核心引擎與視覺畫風子池
  const [engineId, setEngineId] = useState<EngineId>('whatif');
  const [engineLocked, setEngineLocked] = useState<boolean>(false);
  const [activeStylePools, setActiveStylePools] = useState<VisualStylePoolKey[]>([
    'av_style_2d',
    'av_style_print',
    'av_style_3d',
    'av_style_craft',
  ]);

  const [slots, setSlots] = useState<AllSlotsState>(() =>
    createInitialSlots(bagRef.current, initialLoad.wordbank, [
      'av_style_2d',
      'av_style_print',
      'av_style_3d',
      'av_style_craft',
    ])
  );

  // Undo 歷史堆疊（保留最近 15 步抽卡狀態）
  const [history, setHistory] = useState<HistorySnapshot[]>([]);

  // Wildcard + 反寫實視聽開關
  const [wildcardEnabled, setWildcardEnabled] = useState<boolean>(true);
  const [wildcardFusionMode, setWildcardFusionMode] =
    useState<WildcardFusionMode>('literal');
  const [avEnabled, setAvEnabled] = useState<boolean>(true);
  const [canvasEnabled, setCanvasEnabled] = useState<boolean>(false); // 預設關，避免意外出標籤大字
  const [compTwistEnabled, setCompTwistEnabled] = useState<boolean>(false); // 預設關

  // 媒介、遊戲雙核、生圖工具與互動模式
  const [mediaMode, setMediaMode] = useState<MediaMode>('image');
  const [gameSubMode, setGameSubMode] = useState<GameSubMode>('hybrid');
  const [imageToolTarget, setImageToolTarget] =
    useState<ImageToolTarget>('nano_banana');
  const [interactionMode, setInteractionMode] =
    useState<InteractionMode>('interview');
  const [shortPromptLangMode, setShortPromptLangMode] =
    useState<ShortPromptLangMode>('mixed_zh_en');
  const [shortPromptStyleMode, setShortPromptStyleMode] =
    useState<ShortPromptStyleMode>('atmospheric_scene');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // 卡關破冰模式（Unblock 手術刀）狀態
  const [unblockAnchor, setUnblockAnchor] = useState<string>('');
  const [unblockCategory, setUnblockCategory] =
    useState<UnblockCategory>('visual');
  const [unblockExtraSlotEnabled, setUnblockExtraSlotEnabled] =
    useState<boolean>(true);
  const [unblockExtraSlot, setUnblockExtraSlot] =
    useState<UiSlotKey>('av_visual_style');

  // 動畫與彈窗狀態
  const [rollTick, setRollTick] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [wordbankModalOpen, setWordbankModalOpen] = useState<boolean>(false);

  const activeEngine = useMemo(
    () => CORE_ENGINES.find((e) => e.id === engineId) ?? CORE_ENGINES[0],
    [engineId]
  );

  const totalWordbankCount = useMemo(
    () => countTotalEntries(wordbank),
    [wordbank]
  );

  const pushHistory = useCallback(() => {
    const snap: HistorySnapshot = {
      workbenchMode,
      engineId,
      slots: cloneSlotsState(slots),
      activeStylePools: [...activeStylePools],
      gameSubMode,
      unblockCategory,
      unblockExtraSlot,
    };
    setHistory((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snap]);
  }, [
    workbenchMode,
    engineId,
    slots,
    activeStylePools,
    gameSubMode,
    unblockCategory,
    unblockExtraSlot,
  ]);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setWorkbenchMode(last.workbenchMode);
      setEngineId(last.engineId);
      setSlots(cloneSlotsState(last.slots));
      setActiveStylePools([...last.activeStylePools]);
      setGameSubMode(last.gameSubMode);
      setUnblockCategory(last.unblockCategory);
      setUnblockExtraSlot(last.unblockExtraSlot);
      setRollTick((t) => t + 1);
      return prev.slice(0, -1);
    });
  }, []);

  const drawSlotValue = useCallback(
    (
      key: UiSlotKey,
      currentZh?: string,
      poolsOverride?: VisualStylePoolKey[]
    ): SlotState => {
      if (key === 'av_visual_style') {
        return drawFromVisualStylePools(
          bagRef.current,
          wordbank,
          poolsOverride ?? activeStylePools,
          currentZh
        );
      }
      return drawFromSingleSlot(bagRef.current, wordbank, key, currentZh);
    },
    [wordbank, activeStylePools]
  );

  const handleRerollSingleSlot = useCallback(
    (key: UiSlotKey) => {
      if (slots[key]?.locked) return;
      pushHistory();
      setSlots((prev) => {
        if (prev[key].locked) return prev;
        const drawn = drawSlotValue(key, prev[key].value);
        return {
          ...prev,
          [key]: { ...drawn, locked: false },
        };
      });
      setRollTick((t) => t + 1);
    },
    [slots, pushHistory, drawSlotValue]
  );

  const handleToggleSlotLock = useCallback((key: UiSlotKey) => {
    setSlots((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        locked: !prev[key].locked,
      },
    }));
  }, []);

  const handleEditSlotValue = useCallback((key: UiSlotKey, nextValue: string) => {
    setSlots((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        value: nextValue,
        isEdited: true,
        // 手改後不再誤用舊英文或舊私密備忘
        en: undefined,
        note: undefined,
      },
    }));
  }, []);

  const handleToggleStylePool = useCallback(
    (poolKey: VisualStylePoolKey) => {
      setActiveStylePools((prev) => {
        const exists = prev.includes(poolKey);
        if (exists) {
          // 防呆：至少保留 1 類
          if (prev.length <= 1) return prev;
          const next = prev.filter((k) => k !== poolKey);
          // 若目前畫風來自剛取消的子池且未鎖定，自動抽一張新畫風
          if (
            !slots.av_visual_style.locked &&
            slots.av_visual_style.sourcePoolKey === poolKey
          ) {
            pushHistory();
            const drawn = drawFromVisualStylePools(
              bagRef.current,
              wordbank,
              next,
              slots.av_visual_style.value
            );
            setSlots((sPrev) => ({
              ...sPrev,
              av_visual_style: { ...drawn, locked: false },
            }));
          }
          return next;
        }
        return [...prev, poolKey];
      });
    },
    [slots.av_visual_style, pushHistory, wordbank]
  );

  const handleRandomEngine = useCallback(() => {
    if (engineLocked) return;
    pushHistory();
    const otherEngines = CORE_ENGINES.filter((e) => e.id !== engineId);
    const nextEngine =
      otherEngines[Math.floor(Math.random() * otherEngines.length)] ??
      CORE_ENGINES[0];

    setEngineId(nextEngine.id);
    setSlots((prev) => {
      const next = cloneSlotsState(prev);
      for (const s of nextEngine.slots) {
        if (!next[s.key].locked) {
          next[s.key] = drawSlotValue(s.key, next[s.key].value);
        }
      }
      return next;
    });
    setRollTick((t) => t + 1);
  }, [engineLocked, engineId, pushHistory, drawSlotValue]);

  const handleRerollAll = useCallback(() => {
    pushHistory();

    if (workbenchMode === 'unblock') {
      setSlots((prev) => {
        const next = cloneSlotsState(prev);
        if (!next.unblock_constraint.locked) {
          next.unblock_constraint = drawSlotValue(
            'unblock_constraint',
            next.unblock_constraint.value
          );
        }
        if (wildcardEnabled && !next.wildcard.locked) {
          next.wildcard = drawSlotValue('wildcard', next.wildcard.value);
        }
        if (unblockExtraSlotEnabled && !next[unblockExtraSlot].locked) {
          next[unblockExtraSlot] = drawSlotValue(
            unblockExtraSlot,
            next[unblockExtraSlot].value
          );
        }
        return next;
      });
      setRollTick((t) => t + 1);
      setIsSpinning(true);
      window.setTimeout(() => setIsSpinning(false), 180);
      return;
    }

    // Genesis 模式全部重骰
    const isGame = mediaMode === 'game';
    const useNarrative = !isGame || gameSubMode === 'art';
    const useGameMechanics =
      isGame && (gameSubMode === 'mechanics' || gameSubMode === 'hybrid');
    const useAv = avEnabled && (!isGame || gameSubMode !== 'mechanics');

    let targetEngine = activeEngine;
    if (useNarrative && !engineLocked) {
      targetEngine =
        CORE_ENGINES[Math.floor(Math.random() * CORE_ENGINES.length)];
      setEngineId(targetEngine.id);
    }

    setSlots((prev) => {
      const next = cloneSlotsState(prev);

      if (useNarrative) {
        for (const s of targetEngine.slots) {
          if (!next[s.key].locked) {
            next[s.key] = drawSlotValue(s.key, next[s.key].value);
          }
        }
      }

      if (useGameMechanics) {
        for (const s of GAME_MECHANICS_SLOTS) {
          if (!next[s.key].locked) {
            next[s.key] = drawSlotValue(s.key, next[s.key].value);
          }
        }
      }

      if (wildcardEnabled && !next.wildcard.locked) {
        next.wildcard = drawSlotValue('wildcard', next.wildcard.value);
      }

      if (useAv) {
        const avKeys: UiSlotKey[] = [
          'av_mood_atmosphere',
          'av_visual_style',
          'av_lighting_aesthetic',
          'av_color_ratio',
          'av_camera',
          'av_audio',
        ];
        if (!isGame && canvasEnabled) avKeys.push('av_target_canvas');
        if (compTwistEnabled) avKeys.push('av_comp_twist');

        for (const key of avKeys) {
          if (!next[key].locked) {
            next[key] = drawSlotValue(key, next[key].value);
          }
        }
      }

      return next;
    });

    setRollTick((t) => t + 1);
    setIsSpinning(true);
    window.setTimeout(() => setIsSpinning(false), 180);
  }, [
    pushHistory,
    workbenchMode,
    wildcardEnabled,
    unblockExtraSlotEnabled,
    unblockExtraSlot,
    mediaMode,
    gameSubMode,
    avEnabled,
    activeEngine,
    engineLocked,
    canvasEnabled,
    compTwistEnabled,
    drawSlotValue,
  ]);

  const handleUnlockAll = useCallback(() => {
    setEngineLocked(false);
    setSlots((prev) => {
      const next = cloneSlotsState(prev);
      for (const key of Object.keys(next) as UiSlotKey[]) {
        if (next[key].locked) {
          next[key] = { ...next[key], locked: false };
        }
      }
      return next;
    });
  }, []);

  const handleSelectUnblockCategory = (cat: UnblockCategory) => {
    setUnblockCategory(cat);
    const meta = UNBLOCK_CATEGORY_META.find((c) => c.id === cat);
    if (meta) {
      setUnblockExtraSlot(meta.defaultExtraSlot);
    }
  };

  const handleUpdateWordbank = useCallback((nextWordbank: WordbankData) => {
    setWordbank(nextWordbank);
    saveWordbank(nextWordbank);
  }, []);

  const handleApplyCuratedPreset = useCallback(
    (preset: CuratedStylePreset) => {
      pushHistory();
      setActivePresetId(preset.id);

      const pickByIndex = (key: SlotKey, idx: number): SlotState | null => {
        const list = wordbank[key] ?? [];
        if (list.length === 0) return null;
        const entry = list[idx % list.length];
        return {
          value: getEntryZh(entry),
          en: getEntryEn(entry),
          note: getEntryNote(entry),
          locked: false,
          isEdited: false,
          sourcePoolKey: key,
        };
      };

      setSlots((prev) => {
        const next = cloneSlotsState(prev);
        const mood = pickByIndex('av_mood_atmosphere', preset.moodIndex);
        if (mood && !next.av_mood_atmosphere.locked) {
          next.av_mood_atmosphere = mood;
        }
        const style = pickByIndex(preset.stylePool, preset.styleIndex);
        if (style && !next.av_visual_style.locked) {
          next.av_visual_style = style;
        }
        const lighting = pickByIndex(
          'av_lighting_aesthetic',
          preset.lightingIndex
        );
        if (lighting && !next.av_lighting_aesthetic.locked) {
          next.av_lighting_aesthetic = lighting;
        }
        const color = pickByIndex('av_color_ratio', preset.colorIndex);
        if (color && !next.av_color_ratio.locked) {
          next.av_color_ratio = color;
        }
        const cam = pickByIndex('av_camera', preset.cameraIndex);
        if (cam && !next.av_camera.locked) {
          next.av_camera = cam;
        }
        return next;
      });
      setRollTick((t) => t + 1);
    },
    [pushHistory, wordbank]
  );

  const handleResetWordbank = useCallback(() => {
    const fresh = resetWordbankStorage();
    bagRef.current.clearAll();
    setWordbank(fresh);
  }, []);

  // 計算目前畫面活躍區已鎖定數量
  const lockedCount = useMemo(() => {
    let count = 0;
    if (workbenchMode === 'unblock') {
      if (slots.unblock_constraint.locked) count += 1;
      if (wildcardEnabled && slots.wildcard.locked) count += 1;
      if (unblockExtraSlotEnabled && slots[unblockExtraSlot]?.locked) count += 1;
      return count;
    }

    const isGame = mediaMode === 'game';
    const useNarrative = !isGame || gameSubMode === 'art';
    const useGameMechanics =
      isGame && (gameSubMode === 'mechanics' || gameSubMode === 'hybrid');
    const useAv = avEnabled && (!isGame || gameSubMode !== 'mechanics');

    if (useNarrative) {
      if (engineLocked) count += 1;
      for (const s of activeEngine.slots) {
        if (slots[s.key].locked) count += 1;
      }
    }
    if (useGameMechanics) {
      for (const s of GAME_MECHANICS_SLOTS) {
        if (slots[s.key].locked) count += 1;
      }
    }
    if (wildcardEnabled && slots.wildcard.locked) count += 1;
    if (useAv) {
      const avKeys: UiSlotKey[] = [
        'av_mood_atmosphere',
        'av_visual_style',
        'av_lighting_aesthetic',
        'av_color_ratio',
        'av_camera',
        'av_audio',
      ];
      if (!isGame && canvasEnabled) avKeys.push('av_target_canvas');
      if (compTwistEnabled) avKeys.push('av_comp_twist');
      for (const k of avKeys) {
        if (slots[k]?.locked) count += 1;
      }
    }
    return count;
  }, [
    workbenchMode,
    slots,
    wildcardEnabled,
    unblockExtraSlotEnabled,
    unblockExtraSlot,
    mediaMode,
    gameSubMode,
    avEnabled,
    engineLocked,
    activeEngine,
    canvasEnabled,
    compTwistEnabled,
  ]);

  // 快捷鍵：R 重骰、Ctrl+Z / Cmd+Z 退回上一步
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (wordbankModalOpen || e.isComposing) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (history.length > 0) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        handleRerollAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRerollAll, handleUndo, history.length, wordbankModalOpen]);

  // 即時雙輸出編譯
  const compiled = useMemo(
    () =>
      compileProtocolPrompt({
        workbenchMode,
        engineId,
        slots,
        wildcardEnabled,
        wildcardFusionMode,
        avEnabled,
        canvasEnabled,
        compTwistEnabled,
        mediaMode,
        gameSubMode,
        imageToolTarget,
        interactionMode,
        unblockAnchor,
        unblockCategory,
        unblockExtraSlotEnabled,
        unblockExtraSlot,
      }),
    [
      workbenchMode,
      engineId,
      slots,
      wildcardEnabled,
      wildcardFusionMode,
      avEnabled,
      canvasEnabled,
      compTwistEnabled,
      mediaMode,
      gameSubMode,
      imageToolTarget,
      interactionMode,
      unblockAnchor,
      unblockCategory,
      unblockExtraSlotEnabled,
      unblockExtraSlot,
    ]
  );

  const shortPrompt = useMemo(
    () =>
      compileShortImagePrompt({
        workbenchMode,
        engineId,
        slots,
        wildcardEnabled,
        wildcardFusionMode,
        avEnabled,
        canvasEnabled,
        compTwistEnabled,
        mediaMode,
        gameSubMode,
        imageToolTarget,
        langMode: shortPromptLangMode,
        styleMode: shortPromptStyleMode,
        unblockAnchor,
      }),
    [
      workbenchMode,
      engineId,
      slots,
      wildcardEnabled,
      wildcardFusionMode,
      avEnabled,
      canvasEnabled,
      compTwistEnabled,
      mediaMode,
      gameSubMode,
      imageToolTarget,
      shortPromptLangMode,
      shortPromptStyleMode,
      unblockAnchor,
    ]
  );

  const contextBadges = useMemo(() => {
    if (workbenchMode === 'unblock') {
      const cat = UNBLOCK_CATEGORY_META.find((c) => c.id === unblockCategory);
      return ['🔧 卡關破冰', cat ? `${cat.icon} ${cat.label}` : '破冰手術'];
    }
    const badges: string[] = [];
    const mediaMeta = MEDIA_MODE_META.find((m) => m.id === mediaMode);
    if (mediaMeta) badges.push(`${mediaMeta.icon} ${mediaMeta.shortTitle}`);
    if (mediaMode === 'game') {
      const gMeta = GAME_SUBMODE_META.find((g) => g.id === gameSubMode);
      if (gMeta) badges.push(`${gMeta.icon} ${gMeta.label}`);
    } else if (mediaMode === 'image') {
      const toolMeta = IMAGE_TOOL_META.find((t) => t.id === imageToolTarget);
      if (toolMeta) badges.push(toolMeta.badge);
    }
    return badges;
  }, [workbenchMode, unblockCategory, mediaMode, gameSubMode, imageToolTarget]);

  const isGameMode = mediaMode === 'game';
  const showNarrativeEngine = !isGameMode || gameSubMode === 'art';
  const showGameMechanics =
    isGameMode && (gameSubMode === 'mechanics' || gameSubMode === 'hybrid');
  const showAvModule = !isGameMode || gameSubMode !== 'mechanics';

  const currentStylePoolBadge = useMemo(() => {
    const src = slots.av_visual_style.sourcePoolKey;
    const found = VISUAL_STYLE_POOLS.find((p) => p.key === src);
    return found ? found.shortLabel : '畫風池';
  }, [slots.av_visual_style.sourcePoolKey]);

  const getSlotHintForUi = (key: UiSlotKey): string => {
    if (key === 'av_visual_style') {
      return '從上方勾選的畫風子池聯集抽樣（防呆至少保留 1 類）';
    }
    return SLOT_DEFINITION_MAP[key]?.shortHint ?? '';
  };

  const getSlotLabelForUi = (key: UiSlotKey): string => {
    if (key === 'av_visual_style') return '反寫實視覺畫風';
    return SLOT_DEFINITION_MAP[key]?.label ?? key;
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-slate-300 bg-white/95 backdrop-blur-xs shadow-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
              種子鑄造廠｜Seed Foundry
            </h1>
            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-extrabold text-white">
              V2.2
            </span>
          </div>

          {/* Dual Workbench Switcher */}
          <div className="inline-flex rounded-xl border-2 border-slate-300 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setWorkbenchMode('genesis')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                workbenchMode === 'genesis'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white hover:text-slate-950'
              }`}
            >
              <Sprout className="h-3.5 w-3.5 shrink-0" />
              <span>🌱 從零開荒模式</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkbenchMode('unblock')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                workbenchMode === 'unblock'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white hover:text-slate-950'
              }`}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" />
              <span>🔧 卡關破冰模式</span>
            </button>
          </div>

          {/* Toolbar Actions: Undo + Wordbank */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title="退回上一步抽卡狀態（最多保留最近 15 步，快捷鍵 Ctrl+Z）"
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap ${
                history.length > 0
                  ? 'border-slate-300 bg-slate-50 text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Undo2 className="h-3.5 w-3.5 shrink-0" />
              <span>↩️ 退回上一步</span>
              {history.length > 0 && (
                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-800 tabular-nums">
                  {history.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setWordbankModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white transition-colors whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>詞庫管理 ({totalWordbankCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Migration Notice Banner (only when migrated from v1) */}
      {migrationBanner && (
        <div className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{migrationBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setMigrationBanner(null)}
              className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
              aria-label="關閉提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,55%)_minmax(0,45%)] lg:items-start">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Primary Reroll Action Bar */}
            <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRerollAll}
                  className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-5 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-sm hover:bg-slate-800 active:scale-[0.99] transition-all"
                >
                  <Dices
                    className={`h-5 w-5 shrink-0 transition-transform duration-150 ${
                      isSpinning ? 'rotate-45 scale-110' : ''
                    }`}
                  />
                  <span>
                    {workbenchMode === 'genesis'
                      ? '🎲 全部重骰（洗牌袋不重複 · 跳過已鎖定）'
                      : '🎲 重抽破冰干擾手術刀（跳過已鎖定）'}
                  </span>
                </button>

                {lockedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleUnlockAll}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-amber-400 bg-amber-50 px-3.5 py-3 text-xs font-extrabold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      解除鎖定 ({lockedCount})
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] font-medium text-slate-600">
                <span>
                  點擊任何槽位文字即可手改；底層採「不重複洗牌袋」抽樣，可隨時按「↩️ 退回上一步」。
                </span>
                <span className="hidden sm:inline font-mono text-slate-500">
                  快捷鍵：R 重骰 · Ctrl+Z 退回
                </span>
              </div>
            </div>

            {/* ============================================================== */}
            {/* WORKBENCH A: 🌱 從零開荒模式（Genesis）                        */}
            {/* ============================================================== */}
            {workbenchMode === 'genesis' && (
              <>
                {/* MODULE 1: 核心引擎 / 遊戲雙核引擎 (Indigo) */}
                <section
                  id="module-engine"
                  className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-indigo-600 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                        {isGameMode
                          ? '1. 遊戲雙核引擎（玩法機制 × 世界觀美術）'
                          : '1. 核心概念引擎'}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {isGameMode
                          ? GAME_SUBMODE_META.find((g) => g.id === gameSubMode)
                              ?.shortDesc
                          : activeEngine.summary}
                      </p>
                    </div>

                    {showNarrativeEngine && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEngineLocked((prev) => !prev)}
                          aria-pressed={engineLocked}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            engineLocked
                              ? 'bg-amber-500 text-white hover:bg-amber-600'
                              : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {engineLocked ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              <span>已鎖定引擎</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              <span>鎖定引擎</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleRandomEngine}
                          disabled={engineLocked}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            engineLocked
                              ? 'border border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                              : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          <span>隨機換引擎</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Game Mode 3-Stage Dual-Core Switcher */}
                  {isGameMode && (
                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {GAME_SUBMODE_META.map((sub) => {
                        const selected = gameSubMode === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setGameSubMode(sub.id)}
                            className={`rounded-xl border-2 px-3 py-2.5 text-left transition-all ${
                              selected
                                ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs'
                                : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {sub.icon} {sub.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 5 Narrative Engines Selector */}
                  {showNarrativeEngine && (
                    <>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {CORE_ENGINES.map((eng) => {
                          const selected = eng.id === engineId;
                          return (
                            <button
                              key={eng.id}
                              type="button"
                              onClick={() => setEngineId(eng.id)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                                selected
                                  ? 'bg-slate-900 text-white'
                                  : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {eng.name}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-4 space-y-3">
                        {activeEngine.slots.map((slot) => (
                          <SlotCard
                            key={slot.key}
                            label={slot.label}
                            hint={slot.shortHint}
                            state={slots[slot.key]}
                            onReroll={() => handleRerollSingleSlot(slot.key)}
                            onToggleLock={() => handleToggleSlotLock(slot.key)}
                            onEdit={(val) => handleEditSlotValue(slot.key, val)}
                            rollTick={rollTick}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Game Mechanics 3 Slots */}
                  {showGameMechanics && (
                    <div className="mt-4 space-y-3">
                      {GAME_MECHANICS_SLOTS.map((slot) => (
                        <SlotCard
                          key={slot.key}
                          label={slot.label}
                          hint={slot.shortHint}
                          badgeText="玩法引擎"
                          state={slots[slot.key]}
                          onReroll={() => handleRerollSingleSlot(slot.key)}
                          onToggleLock={() => handleToggleSlotLock(slot.key)}
                          onEdit={(val) => handleEditSlotValue(slot.key, val)}
                          rollTick={rollTick}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* MODULE 2: Wildcard 異物破壞槽 (Amber) */}
                <section
                  id="module-wildcard"
                  className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-amber-500 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                        2. Wildcard 異物破壞槽
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        強行注入八竿子打不著的荒謬異物，逼迫跳出平庸思維。
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setWildcardEnabled((prev) => !prev)}
                      aria-pressed={wildcardEnabled}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                        wildcardEnabled
                          ? 'bg-amber-500 text-white hover:bg-amber-600'
                          : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {wildcardEnabled ? '已開啟' : '已關閉'}
                    </button>
                  </div>

                  {wildcardEnabled && (
                    <div className="mt-4 space-y-3">
                      {/* Wildcard 二選一融合模式 */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {WILDCARD_FUSION_META.map((mode) => {
                          const selected = wildcardFusionMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setWildcardFusionMode(mode.id)}
                              className={`rounded-xl border-2 px-3 py-2 text-left transition-all ${
                                selected
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-white'
                              }`}
                            >
                              <div className="text-xs font-extrabold">
                                {mode.label}
                              </div>
                              <p
                                className={`mt-0.5 text-[11px] leading-snug ${
                                  selected ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {mode.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <SlotCard
                        label={WILDCARD_SLOT.label}
                        hint={WILDCARD_SLOT.shortHint}
                        state={slots.wildcard}
                        onReroll={() => handleRerollSingleSlot('wildcard')}
                        onToggleLock={() => handleToggleSlotLock('wildcard')}
                        onEdit={(val) => handleEditSlotValue('wildcard', val)}
                        rollTick={rollTick}
                      />
                    </div>
                  )}
                </section>

                {/* MODULE 3: 反寫實專家視聽公式 (Teal) */}
                {showAvModule && (
                  <section
                    id="module-av"
                    className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-teal-600 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                          3. 反寫實專家視聽公式
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-600">
                          拒絕寫實 AI 糖水味：鎖定畫風媒材、風格化光影、色彩面積比例與鏡頭聽覺。
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAvEnabled((prev) => !prev)}
                        aria-pressed={avEnabled}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                          avEnabled
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {avEnabled ? '已開啟' : '已關閉'}
                      </button>
                    </div>

                    {avEnabled && (
                      <div className="mt-4 space-y-3">
                        {/* 已驗證意境風格配方快捷列（媒材×光影×色彩×感覺不打架） */}
                        <div className="rounded-xl border-2 border-teal-200 bg-teal-50/60 p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-teal-950">
                              🏆 已驗證意境風格配方（一鍵套用，媒材不打架）
                            </span>
                            <span className="text-[11px] text-teal-700">
                              跳過已鎖定槽位 · 可隨時 Undo 退回
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {CURATED_STYLE_PRESETS.map((preset) => {
                              const selected = activePresetId === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() =>
                                    handleApplyCuratedPreset(preset)
                                  }
                                  title={preset.tag}
                                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all ${
                                    selected
                                      ? 'bg-teal-800 text-white shadow-xs'
                                      : 'border border-teal-300 bg-white text-teal-900 hover:bg-teal-700 hover:text-white'
                                  }`}
                                >
                                  {preset.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* 感覺與意境氛圍 */}
                        <SlotCard
                          label={SLOT_DEFINITION_MAP.av_mood_atmosphere.label}
                          hint={
                            SLOT_DEFINITION_MAP.av_mood_atmosphere.shortHint
                          }
                          badgeText="感覺類型"
                          state={slots.av_mood_atmosphere}
                          onReroll={() => {
                            setActivePresetId(null);
                            handleRerollSingleSlot('av_mood_atmosphere');
                          }}
                          onToggleLock={() =>
                            handleToggleSlotLock('av_mood_atmosphere')
                          }
                          onEdit={(val) =>
                            handleEditSlotValue('av_mood_atmosphere', val)
                          }
                          rollTick={rollTick}
                        />

                        {/* 視覺畫風合併槽 + 4 顆複選膠囊（防呆至少保留 1 類） */}
                        <SlotCard
                          label="反寫實視覺畫風"
                          badgeText={currentStylePoolBadge}
                          state={slots.av_visual_style}
                          onReroll={() =>
                            handleRerollSingleSlot('av_visual_style')
                          }
                          onToggleLock={() =>
                            handleToggleSlotLock('av_visual_style')
                          }
                          onEdit={(val) =>
                            handleEditSlotValue('av_visual_style', val)
                          }
                          rollTick={rollTick}
                          extraHeader={
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-500 mr-1">
                                抽樣畫風池（至少 1 類）：
                              </span>
                              {VISUAL_STYLE_POOLS.map((pool) => {
                                const active = activeStylePools.includes(
                                  pool.key
                                );
                                const isLastRemaining =
                                  active && activeStylePools.length === 1;
                                return (
                                  <button
                                    key={pool.key}
                                    type="button"
                                    onClick={() =>
                                      handleToggleStylePool(pool.key)
                                    }
                                    title={
                                      isLastRemaining
                                        ? '防呆保護：至少須保留 1 個畫風子池'
                                        : pool.shortHint
                                    }
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                                      active
                                        ? 'bg-teal-700 text-white hover:bg-teal-800'
                                        : 'border border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-200'
                                    } ${isLastRemaining ? 'ring-2 ring-teal-300' : ''}`}
                                  >
                                    {active ? '✓ ' : ''}
                                    {pool.shortLabel}
                                  </button>
                                );
                              })}
                            </div>
                          }
                        />

                        {/* 風格化光影美感設計 */}
                        <SlotCard
                          label={SLOT_DEFINITION_MAP.av_lighting_aesthetic.label}
                          hint={SLOT_DEFINITION_MAP.av_lighting_aesthetic.shortHint}
                          state={slots.av_lighting_aesthetic}
                          onReroll={() =>
                            handleRerollSingleSlot('av_lighting_aesthetic')
                          }
                          onToggleLock={() =>
                            handleToggleSlotLock('av_lighting_aesthetic')
                          }
                          onEdit={(val) =>
                            handleEditSlotValue('av_lighting_aesthetic', val)
                          }
                          rollTick={rollTick}
                        />

                        {/* 色彩面積比例策略 */}
                        <SlotCard
                          label={SLOT_DEFINITION_MAP.av_color_ratio.label}
                          hint={SLOT_DEFINITION_MAP.av_color_ratio.shortHint}
                          state={slots.av_color_ratio}
                          onReroll={() =>
                            handleRerollSingleSlot('av_color_ratio')
                          }
                          onToggleLock={() =>
                            handleToggleSlotLock('av_color_ratio')
                          }
                          onEdit={(val) =>
                            handleEditSlotValue('av_color_ratio', val)
                          }
                          rollTick={rollTick}
                        />

                        {/* 鏡頭與空間關係 */}
                        <SlotCard
                          label={SLOT_DEFINITION_MAP.av_camera.label}
                          hint={SLOT_DEFINITION_MAP.av_camera.shortHint}
                          state={slots.av_camera}
                          onReroll={() => handleRerollSingleSlot('av_camera')}
                          onToggleLock={() => handleToggleSlotLock('av_camera')}
                          onEdit={(val) =>
                            handleEditSlotValue('av_camera', val)
                          }
                          rollTick={rollTick}
                        />

                        {/* 聽覺地景與節奏 */}
                        <SlotCard
                          label={SLOT_DEFINITION_MAP.av_audio.label}
                          hint={SLOT_DEFINITION_MAP.av_audio.shortHint}
                          badgeText={
                            mediaMode === 'image' ? '✨ 自動通感轉譯' : undefined
                          }
                          state={slots.av_audio}
                          onReroll={() => handleRerollSingleSlot('av_audio')}
                          onToggleLock={() => handleToggleSlotLock('av_audio')}
                          onEdit={(val) => handleEditSlotValue('av_audio', val)}
                          rollTick={rollTick}
                        />

                        {/* 選配開關列：用途載體（遊戲模式自動隱藏） + 進階構圖巧思 */}
                        <div className="rounded-xl border-2 border-slate-200 bg-slate-50 p-3 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-700 mr-1">
                              進階視聽選配：
                            </span>

                            {!isGameMode ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setCanvasEnabled((prev) => !prev)
                                }
                                aria-pressed={canvasEnabled}
                                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                                  canvasEnabled
                                    ? 'bg-slate-900 text-white'
                                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {canvasEnabled ? '✓ ' : ''}用途載體（海報／封面用，預設關）
                              </button>
                            ) : (
                              <span className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                                用途載體（遊戲模式已自動隱藏且不寫入）
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setCompTwistEnabled((prev) => !prev)
                              }
                              aria-pressed={compTwistEnabled}
                              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                                compTwistEnabled
                                  ? 'bg-slate-900 text-white'
                                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {compTwistEnabled ? '✓ ' : ''}進階構圖巧思（預設關）
                            </button>
                          </div>

                          {!isGameMode && canvasEnabled && (
                            <SlotCard
                              label={SLOT_DEFINITION_MAP.av_target_canvas.label}
                              hint={
                                SLOT_DEFINITION_MAP.av_target_canvas.shortHint
                              }
                              state={slots.av_target_canvas}
                              onReroll={() =>
                                handleRerollSingleSlot('av_target_canvas')
                              }
                              onToggleLock={() =>
                                handleToggleSlotLock('av_target_canvas')
                              }
                              onEdit={(val) =>
                                handleEditSlotValue('av_target_canvas', val)
                              }
                              rollTick={rollTick}
                            />
                          )}

                          {compTwistEnabled && (
                            <SlotCard
                              label={SLOT_DEFINITION_MAP.av_comp_twist.label}
                              hint={SLOT_DEFINITION_MAP.av_comp_twist.shortHint}
                              state={slots.av_comp_twist}
                              onReroll={() =>
                                handleRerollSingleSlot('av_comp_twist')
                              }
                              onToggleLock={() =>
                                handleToggleSlotLock('av_comp_twist')
                              }
                              onEdit={(val) =>
                                handleEditSlotValue('av_comp_twist', val)
                              }
                              rollTick={rollTick}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* MODULE 4: 目標媒介與輸出控制 (Slate) */}
                <section
                  id="module-target"
                  className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-slate-700 bg-white p-5 shadow-sm space-y-5"
                >
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                      4. 目標媒介與輸出控制
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      決定領域專家推演框架、生圖工具語法適配與 AI 互動節奏。
                    </p>
                  </div>

                  {/* Media Mode */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-800">
                      目標創作媒介
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {MEDIA_MODE_META.map((mode) => {
                        const selected = mediaMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setMediaMode(mode.id)}
                            className={`rounded-xl border-2 p-3 text-left transition-all ${
                              selected
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-slate-400 hover:bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {mode.icon} {mode.shortTitle}
                            </div>
                            <p
                              className={`mt-1 text-[11px] leading-snug ${
                                selected ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {mode.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Image Tool Adaptation (ONLY shown in Image Mode) */}
                  {mediaMode === 'image' && (
                    <div className="space-y-2 rounded-xl border-2 border-teal-200 bg-teal-50/50 p-3.5">
                      <div className="text-xs font-extrabold text-teal-950">
                        目標生圖工具適配（同步套用於深度協議與一鍵直出短 Prompt）
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {IMAGE_TOOL_META.map((tool) => {
                          const selected = imageToolTarget === tool.id;
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              onClick={() => setImageToolTarget(tool.id)}
                              className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                                selected
                                  ? 'border-teal-800 bg-teal-700 text-white shadow-xs'
                                  : 'border-slate-300 bg-white text-slate-800 hover:border-teal-500'
                              }`}
                            >
                              <div className="text-xs font-extrabold">
                                {tool.label}
                              </div>
                              <p
                                className={`mt-1 text-[11px] leading-snug ${
                                  selected ? 'text-teal-100' : 'text-slate-600'
                                }`}
                              >
                                {tool.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Interaction Mode */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-800">
                      AI 互動推演模式
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {INTERACTION_MODE_META.map((mode) => {
                        const selected = interactionMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setInteractionMode(mode.id)}
                            className={`rounded-xl border-2 p-3 text-left transition-all ${
                              selected
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-slate-400 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-extrabold">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] ${
                                  selected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {mode.code}
                              </span>
                              <span>{mode.title}</span>
                            </div>
                            <p
                              className={`mt-1 text-[11px] leading-snug ${
                                selected ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {mode.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ============================================================== */}
            {/* WORKBENCH B: 🔧 卡關破冰模式（Unblock 手術刀）                 */}
            {/* ============================================================== */}
            {workbenchMode === 'unblock' && (
              <>
                {/* Anchor Input + Stuck Category */}
                <section className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-indigo-600 bg-white p-5 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                      1. 我的既有專案錨點（AI 將嚴格鎖死此核心）
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      貼上你做到一半卡關的專案現況、主角、世界觀或目前遇到瓶頸的地方；編譯出的協議會禁止 AI 推翻重寫。
                    </p>
                  </div>

                  <textarea
                    value={unblockAnchor}
                    onChange={(e) => setUnblockAnchor(e.target.value)}
                    rows={4}
                    placeholder="例如：我正在做一款以台北老舊地下街為背景的橫向探索獨立遊戲，玩家扮演夜班水電工，但目前關卡解謎覺得太像普通找鑰匙開門，畫面也太灰暗無聊..."
                    className="w-full rounded-xl border-2 border-slate-300 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-700 focus:bg-white"
                  />

                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-800">
                      目前卡關類型（將自動搭配推薦干擾槽）
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {UNBLOCK_CATEGORY_META.map((cat) => {
                        const selected = unblockCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleSelectUnblockCategory(cat.id)}
                            className={`rounded-xl border-2 p-3 text-left transition-all ${
                              selected
                                ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs'
                                : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {cat.icon} {cat.label}
                            </div>
                            <p
                              className={`mt-1 text-[11px] leading-snug ${
                                selected ? 'text-indigo-100' : 'text-slate-600'
                              }`}
                            >
                              {cat.hint}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* 2~3 Surgical Interference Slots */}
                <section className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-amber-500 bg-white p-5 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                      2. 精準干擾手術槽（2～3 顆，避免資訊過載）
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      只留下最犀利的破局約束牌、異物與 1 顆自選視聽／玩法變因，逼出 3 個翻轉方案。
                    </p>
                  </div>

                  {/* Slot 1: Oblique Unblock Constraint (always active) */}
                  <SlotCard
                    label={UNBLOCK_CONSTRAINT_SLOT.label}
                    hint={UNBLOCK_CONSTRAINT_SLOT.shortHint}
                    badgeText="破局核心"
                    state={slots.unblock_constraint}
                    onReroll={() =>
                      handleRerollSingleSlot('unblock_constraint')
                    }
                    onToggleLock={() =>
                      handleToggleSlotLock('unblock_constraint')
                    }
                    onEdit={(val) =>
                      handleEditSlotValue('unblock_constraint', val)
                    }
                    rollTick={rollTick}
                  />

                  {/* Slot 2: Wildcard (toggleable) */}
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800">
                        干擾槽 2：Wildcard 異物碰撞
                      </span>
                      <button
                        type="button"
                        onClick={() => setWildcardEnabled((prev) => !prev)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                          wildcardEnabled
                            ? 'bg-amber-500 text-white'
                            : 'border border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {wildcardEnabled ? '已啟用' : '已關閉'}
                      </button>
                    </div>
                    {wildcardEnabled && (
                      <SlotCard
                        label={WILDCARD_SLOT.label}
                        hint={WILDCARD_SLOT.shortHint}
                        state={slots.wildcard}
                        onReroll={() => handleRerollSingleSlot('wildcard')}
                        onToggleLock={() => handleToggleSlotLock('wildcard')}
                        onEdit={(val) => handleEditSlotValue('wildcard', val)}
                        rollTick={rollTick}
                      />
                    )}
                  </div>

                  {/* Slot 3: 1 User-picked AV or Gameplay Slot */}
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800">
                        干擾槽 3：自選 1 顆視聽或玩法槽
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={unblockExtraSlot}
                          onChange={(e) =>
                            setUnblockExtraSlot(e.target.value as UiSlotKey)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 outline-none focus:border-slate-900"
                        >
                          {UNBLOCK_EXTRA_SLOT_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              [{opt.category}] {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setUnblockExtraSlotEnabled((prev) => !prev)
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                            unblockExtraSlotEnabled
                              ? 'bg-teal-700 text-white'
                              : 'border border-slate-300 bg-white text-slate-600'
                          }`}
                        >
                          {unblockExtraSlotEnabled ? '已啟用' : '已關閉'}
                        </button>
                      </div>
                    </div>

                    {unblockExtraSlotEnabled && (
                      <SlotCard
                        label={getSlotLabelForUi(unblockExtraSlot)}
                        hint={getSlotHintForUi(unblockExtraSlot)}
                        badgeText={
                          unblockExtraSlot === 'av_visual_style'
                            ? currentStylePoolBadge
                            : undefined
                        }
                        state={slots[unblockExtraSlot]}
                        onReroll={() =>
                          handleRerollSingleSlot(unblockExtraSlot)
                        }
                        onToggleLock={() =>
                          handleToggleSlotLock(unblockExtraSlot)
                        }
                        onEdit={(val) =>
                          handleEditSlotValue(unblockExtraSlot, val)
                        }
                        rollTick={rollTick}
                      />
                    )}
                  </div>

                  {/* Interaction Mode for Unblock */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                    {INTERACTION_MODE_META.map((mode) => {
                      const selected = interactionMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setInteractionMode(mode.id)}
                          className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition-all ${
                            selected
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-white'
                          }`}
                        >
                          {mode.code}：{mode.title}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}
          </div>

          {/* RIGHT COLUMN: Sticky Dual-Output Compiler */}
          <div className="lg:sticky lg:top-20">
            <PromptPreviewPanel
              compiled={compiled}
              shortPrompt={shortPrompt}
              shortPromptLangMode={shortPromptLangMode}
              onChangeShortPromptLangMode={setShortPromptLangMode}
              shortPromptStyleMode={shortPromptStyleMode}
              onChangeShortPromptStyleMode={setShortPromptStyleMode}
              contextBadges={contextBadges}
            />
          </div>
        </div>
      </main>

      {/* Wordbank Modal */}
      <WordbankModal
        isOpen={wordbankModalOpen}
        onClose={() => setWordbankModalOpen(false)}
        wordbank={wordbank}
        onUpdateWordbank={handleUpdateWordbank}
        onResetWordbank={handleResetWordbank}
      />
    </div>
  );
}
