import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Dices,
  Lock,
  Shuffle,
  Unlock,
} from 'lucide-react';
import {
  ALL_SLOT_DEFINITIONS,
  AV_SLOTS,
  CORE_ENGINES,
  INTERACTION_MODE_META,
  MEDIA_MODE_META,
  WILDCARD_SLOT,
} from './data/engines';
import {
  AllSlotsState,
  EngineId,
  InteractionMode,
  MediaMode,
  SlotKey,
  WordbankData,
} from './types/foundry';
import {
  countTotalEntries,
  loadWordbank,
  resetWordbankStorage,
  saveWordbank,
} from './utils/wordbankStorage';
import { compileProtocolPrompt } from './utils/promptCompiler';
import { SlotCard } from './components/SlotCard';
import { PromptPreviewPanel } from './components/PromptPreviewPanel';
import { WordbankModal } from './components/WordbankModal';

function pickRandomItem(pool: string[], currentValue?: string): string {
  if (!pool || pool.length === 0) return '';
  if (pool.length === 1) return pool[0];
  const candidates =
    currentValue && pool.length > 1
      ? pool.filter((item) => item !== currentValue)
      : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}

function createInitialSlots(wordbank: WordbankData): AllSlotsState {
  const state = {} as AllSlotsState;
  for (const def of ALL_SLOT_DEFINITIONS) {
    state[def.key] = {
      value: pickRandomItem(wordbank[def.key]),
      locked: false,
      isEdited: false,
    };
  }
  return state;
}

export default function App() {
  const [wordbank, setWordbank] = useState<WordbankData>(() => loadWordbank());
  const [engineId, setEngineId] = useState<EngineId>('whatif');
  const [engineLocked, setEngineLocked] = useState<boolean>(false);
  const [slots, setSlots] = useState<AllSlotsState>(() =>
    createInitialSlots(wordbank)
  );

  const [wildcardEnabled, setWildcardEnabled] = useState<boolean>(true);
  const [avEnabled, setAvEnabled] = useState<boolean>(true);

  const [mediaMode, setMediaMode] = useState<MediaMode>('image');
  const [interactionMode, setInteractionMode] =
    useState<InteractionMode>('interview');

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

  // Count locked active slots (plus engine lock) for clarity
  const lockedCount = useMemo(() => {
    let count = engineLocked ? 1 : 0;
    for (const s of activeEngine.slots) {
      if (slots[s.key].locked) count += 1;
    }
    if (wildcardEnabled && slots[WILDCARD_SLOT.key].locked) count += 1;
    if (avEnabled) {
      for (const s of AV_SLOTS) {
        if (slots[s.key].locked) count += 1;
      }
    }
    return count;
  }, [activeEngine, engineLocked, slots, wildcardEnabled, avEnabled]);

  const compiled = useMemo(
    () =>
      compileProtocolPrompt({
        engineId,
        slots,
        wildcardEnabled,
        avEnabled,
        mediaMode,
        interactionMode,
      }),
    [engineId, slots, wildcardEnabled, avEnabled, mediaMode, interactionMode]
  );

  const handleRerollSingleSlot = useCallback(
    (key: SlotKey) => {
      setSlots((prev) => {
        if (prev[key].locked) return prev;
        return {
          ...prev,
          [key]: {
            ...prev[key],
            value: pickRandomItem(wordbank[key], prev[key].value),
            isEdited: false,
          },
        };
      });
      setRollTick((t) => t + 1);
    },
    [wordbank]
  );

  const handleToggleSlotLock = useCallback((key: SlotKey) => {
    setSlots((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        locked: !prev[key].locked,
      },
    }));
  }, []);

  const handleEditSlotValue = useCallback((key: SlotKey, nextValue: string) => {
    setSlots((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        value: nextValue,
        isEdited: true,
      },
    }));
  }, []);

  const handleRandomEngine = useCallback(() => {
    if (engineLocked) return;
    const otherEngines = CORE_ENGINES.filter((e) => e.id !== engineId);
    const nextEngine =
      otherEngines[Math.floor(Math.random() * otherEngines.length)] ??
      CORE_ENGINES[0];

    setEngineId(nextEngine.id);
    setSlots((prev) => {
      const next = { ...prev };
      for (const s of nextEngine.slots) {
        if (!next[s.key].locked) {
          next[s.key] = {
            ...next[s.key],
            value: pickRandomItem(wordbank[s.key], next[s.key].value),
            isEdited: false,
          };
        }
      }
      return next;
    });
    setRollTick((t) => t + 1);
  }, [engineId, engineLocked, wordbank]);

  const handleRerollAll = useCallback(() => {
    let targetEngine = activeEngine;

    if (!engineLocked) {
      const randomIndex = Math.floor(Math.random() * CORE_ENGINES.length);
      targetEngine = CORE_ENGINES[randomIndex];
      setEngineId(targetEngine.id);
    }

    setSlots((prev) => {
      const next = { ...prev };

      // Reroll active engine's 3 slots (skip locked)
      for (const s of targetEngine.slots) {
        if (!next[s.key].locked) {
          next[s.key] = {
            ...next[s.key],
            value: pickRandomItem(wordbank[s.key], next[s.key].value),
            isEdited: false,
          };
        }
      }

      // Reroll Wildcard if enabled and unlocked
      if (wildcardEnabled && !next[WILDCARD_SLOT.key].locked) {
        next[WILDCARD_SLOT.key] = {
          ...next[WILDCARD_SLOT.key],
          value: pickRandomItem(
            wordbank[WILDCARD_SLOT.key],
            next[WILDCARD_SLOT.key].value
          ),
          isEdited: false,
        };
      }

      // Reroll Audiovisual 4 slots if enabled and unlocked
      if (avEnabled) {
        for (const s of AV_SLOTS) {
          if (!next[s.key].locked) {
            next[s.key] = {
              ...next[s.key],
              value: pickRandomItem(wordbank[s.key], next[s.key].value),
              isEdited: false,
            };
          }
        }
      }

      return next;
    });

    setRollTick((t) => t + 1);
    setIsSpinning(true);
    window.setTimeout(() => setIsSpinning(false), 180);
  }, [activeEngine, engineLocked, wordbank, wildcardEnabled, avEnabled]);

  const handleUnlockAll = useCallback(() => {
    setEngineLocked(false);
    setSlots((prev) => {
      const next = { ...prev };
      for (const def of ALL_SLOT_DEFINITIONS) {
        if (next[def.key].locked) {
          next[def.key] = { ...next[def.key], locked: false };
        }
      }
      return next;
    });
  }, []);

  const handleUpdateWordbank = useCallback((nextWordbank: WordbankData) => {
    setWordbank(nextWordbank);
    saveWordbank(nextWordbank);
  }, []);

  const handleResetWordbank = useCallback(() => {
    const fresh = resetWordbankStorage();
    setWordbank(fresh);
  }, []);

  // Optional keyboard shortcut: press R (outside text fields & modal) to reroll all
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (wordbankModalOpen) return;
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRerollAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRerollAll, wordbankModalOpen]);

  return (
    <div className="min-h-screen bg-[#F6F6F7] text-zinc-900">
      {/* Top Bar: Clean, minimal 3-zone header */}
      <header className="border-b border-zinc-200/90 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
              種子鑄造廠｜Seed Foundry
            </h1>
            <span className="hidden md:inline text-xs text-zinc-500 truncate">
              專家級拉霸靈感生產器與 AI 協議編譯器
            </span>
          </div>

          <nav className="hidden xl:flex items-center gap-6 text-xs font-medium text-zinc-500">
            <a
              href="#module-engine"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              核心引擎
            </a>
            <a
              href="#module-wildcard"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              異物破壞槽
            </a>
            <a
              href="#module-av"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              專家視聽公式
            </a>
            <a
              href="#module-target"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              媒介與推演模式
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setWordbankModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>詞庫管理／補貨</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace (55% Left / 45% Sticky Right on Desktop) */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,55%)_minmax(0,45%)] lg:items-start">
          {/* LEFT COLUMN: Slot Machine Workspace */}
          <div className="space-y-6">
            {/* Primary One-Hand Reroll Action Bar */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handleRerollAll}
                  className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-xl bg-zinc-900 px-5 py-3.5 text-base font-bold text-white shadow-xs hover:bg-zinc-800 active:scale-[0.99] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-900"
                >
                  <Dices
                    className={`h-5 w-5 shrink-0 transition-transform duration-150 ${
                      isSpinning ? 'rotate-45 scale-110' : ''
                    }`}
                  />
                  <span>🎲 全部重骰（跳過已鎖定）</span>
                </button>

                {lockedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleUnlockAll}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      解除全部鎖定 ({lockedCount})
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-zinc-500">
                <span>
                  點擊任何槽位文字皆可直接手改；按「鎖定」保留滿意的變數後再連按重骰。
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-zinc-400">
                  快捷鍵：R
                </span>
              </div>
            </div>

            {/* MODULE 1: 核心概念引擎 */}
            <section
              id="module-engine"
              className={`rounded-2xl border bg-white p-5 transition-colors ${
                engineLocked
                  ? 'border-amber-400/90'
                  : 'border-zinc-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-zinc-900">
                    1. 核心概念引擎
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {activeEngine.summary}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEngineLocked((prev) => !prev)}
                    aria-pressed={engineLocked}
                    title={
                      engineLocked
                        ? '已鎖定引擎（全部重骰時維持目前引擎）'
                        : '鎖定目前引擎骨架'
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      engineLocked
                        ? 'bg-amber-500 text-white hover:bg-amber-600'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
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
                    title={
                      engineLocked
                        ? '引擎已鎖定，解鎖後可隨機切換'
                        : '隨機抽換另一套概念引擎'
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      engineLocked
                        ? 'bg-zinc-100/70 text-zinc-300 cursor-not-allowed'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-900 hover:text-white'
                    }`}
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>隨機換引擎</span>
                  </button>
                </div>
              </div>

              {/* 5 Engine Switcher Tabs */}
              <div
                role="tablist"
                aria-label="選擇核心概念引擎"
                className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-zinc-100/90 p-1.5"
              >
                {CORE_ENGINES.map((engine) => {
                  const isActive = engine.id === engineId;
                  return (
                    <button
                      key={engine.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setEngineId(engine.id)}
                      className={`flex-1 min-w-[104px] rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200/80'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/50'
                      }`}
                    >
                      <span>{engine.name}</span>
                      <span
                        className={`ml-1 text-[10px] font-normal ${
                          isActive ? 'text-zinc-500' : 'text-zinc-400'
                        }`}
                      >
                        {engine.englishName}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 3 Slots of Active Engine */}
              <div className="mt-4 space-y-3">
                {activeEngine.slots.map((slotDef) => (
                  <SlotCard
                    key={slotDef.key}
                    definition={slotDef}
                    state={slots[slotDef.key]}
                    poolCount={wordbank[slotDef.key].length}
                    rollTick={rollTick}
                    onToggleLock={() => handleToggleSlotLock(slotDef.key)}
                    onReroll={() => handleRerollSingleSlot(slotDef.key)}
                    onChangeValue={(val) =>
                      handleEditSlotValue(slotDef.key, val)
                    }
                  />
                ))}
              </div>
            </section>

            {/* MODULE 2: Wildcard 強制異物破壞槽 */}
            <section
              id="module-wildcard"
              className="rounded-2xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-zinc-900">
                    2. Wildcard 強制異物破壞槽
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    強行塞入看似毫不相干的具體物件或荒謬人物，打破直線聯想。
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={wildcardEnabled}
                  onClick={() => setWildcardEnabled((prev) => !prev)}
                  className="inline-flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 rounded-lg p-1"
                >
                  <span
                    className={`text-xs font-semibold ${
                      wildcardEnabled ? 'text-zinc-900' : 'text-zinc-400'
                    }`}
                  >
                    {wildcardEnabled ? '已開啟' : '已關閉'}
                  </span>
                  <span
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      wildcardEnabled ? 'bg-zinc-900' : 'bg-zinc-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        wildcardEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </div>

              {wildcardEnabled ? (
                <div className="mt-4">
                  <SlotCard
                    definition={WILDCARD_SLOT}
                    state={slots[WILDCARD_SLOT.key]}
                    poolCount={wordbank[WILDCARD_SLOT.key].length}
                    rollTick={rollTick}
                    onToggleLock={() =>
                      handleToggleSlotLock(WILDCARD_SLOT.key)
                    }
                    onReroll={() => handleRerollSingleSlot(WILDCARD_SLOT.key)}
                    onChangeValue={(val) =>
                      handleEditSlotValue(WILDCARD_SLOT.key, val)
                    }
                  />
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500">
                  目前已關閉異物破壞槽，右側編譯的 AI 協議將只使用核心概念引擎與其他已開啟模組。
                </p>
              )}
            </section>

            {/* MODULE 3: 專家級視聽公式拉霸 */}
            <section
              id="module-av"
              className="rounded-2xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-zinc-900">
                    3. 專家級視聽公式拉霸
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    從鏡頭壓迫感、物理光源媒材、色彩面積比例到聽覺節奏，直接釘死質感基準。
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={avEnabled}
                  onClick={() => setAvEnabled((prev) => !prev)}
                  className="inline-flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 rounded-lg p-1"
                >
                  <span
                    className={`text-xs font-semibold ${
                      avEnabled ? 'text-zinc-900' : 'text-zinc-400'
                    }`}
                  >
                    {avEnabled ? '已開啟' : '已關閉'}
                  </span>
                  <span
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      avEnabled ? 'bg-zinc-900' : 'bg-zinc-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        avEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </div>

              {avEnabled ? (
                <div className="mt-4 space-y-3">
                  {AV_SLOTS.map((slotDef) => (
                    <SlotCard
                      key={slotDef.key}
                      definition={slotDef}
                      state={slots[slotDef.key]}
                      poolCount={wordbank[slotDef.key].length}
                      rollTick={rollTick}
                      onToggleLock={() => handleToggleSlotLock(slotDef.key)}
                      onReroll={() => handleRerollSingleSlot(slotDef.key)}
                      onChangeValue={(val) =>
                        handleEditSlotValue(slotDef.key, val)
                      }
                      synesthesiaActive={
                        slotDef.key === 'av_audio' && mediaMode === 'image'
                      }
                      compact
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500">
                  目前已關閉視聽公式拉霸，將交由 AI 依概念自行判斷適合的鏡頭、光影與聲音表現。
                </p>
              )}
            </section>

            {/* MODULE 4: 目標媒介與推演模式選擇器 */}
            <section
              id="module-target"
              className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-5"
            >
              <div>
                <h2 className="text-base font-bold tracking-tight text-zinc-900">
                  4. 目標媒介與推演模式
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  即時決定右側編譯出的領域專家底層框架、產出格式與 AI 訪談節奏。
                </p>
              </div>

              {/* Media Mode Selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-zinc-700">
                  選擇目標媒介框架
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {MEDIA_MODE_META.map((mode) => {
                    const selected = mediaMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setMediaMode(mode.id)}
                        aria-pressed={selected}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-300 hover:bg-zinc-50'
                        }`}
                      >
                        <div className="text-sm font-bold leading-snug">
                          <span className="mr-1.5">{mode.icon}</span>
                          {mode.title}
                        </div>
                        <p
                          className={`mt-1.5 text-xs leading-relaxed ${
                            selected ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {mode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interaction Rhythm Selector */}
              <div className="space-y-2 pt-1 border-t border-zinc-100">
                <div className="text-xs font-semibold text-zinc-700">
                  互動推演節奏開關
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {INTERACTION_MODE_META.map((item) => {
                    const selected = interactionMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setInteractionMode(item.id)}
                        aria-pressed={selected}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                            : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/70'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-900">
                            {item.code}：{item.title}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Sticky Real-Time Prompt Compiler */}
          <PromptPreviewPanel
            compiled={compiled}
            mediaMode={mediaMode}
            interactionMode={interactionMode}
            totalWordbankCount={totalWordbankCount}
            onOpenWordbank={() => setWordbankModalOpen(true)}
          />
        </div>
      </main>

      {/* Wordbank Manager Modal */}
      <WordbankModal
        isOpen={wordbankModalOpen}
        wordbank={wordbank}
        onClose={() => setWordbankModalOpen(false)}
        onUpdateWordbank={handleUpdateWordbank}
        onResetWordbank={handleResetWordbank}
      />
    </div>
  );
}
