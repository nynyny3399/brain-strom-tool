import { CORE_ENGINES, IMAGE_TOOL_META } from '../data/engines';
import {
  AllSlotsState,
  EngineId,
  GameSubMode,
  ImageToolTarget,
  MediaMode,
  ShortPromptLangMode,
  ShortPromptResult,
  ShortPromptStyleMode,
  UiSlotKey,
  WildcardFusionMode,
  WorkbenchMode,
} from '../types/foundry';

export interface CompileShortPromptInput {
  workbenchMode: WorkbenchMode;
  engineId: EngineId;
  slots: AllSlotsState;
  wildcardEnabled: boolean;
  wildcardFusionMode: WildcardFusionMode;
  avEnabled: boolean;
  canvasEnabled: boolean;
  compTwistEnabled: boolean;
  mediaMode: MediaMode;
  gameSubMode: GameSubMode;
  imageToolTarget: ImageToolTarget;
  langMode: ShortPromptLangMode;
  styleMode: ShortPromptStyleMode;
  unblockAnchor: string;
}

/**
 * 嚴格僅讀取 en 或 zh，絕不讀取或輸出 note。
 */
function pickEn(slots: AllSlotsState, key: UiSlotKey): string {
  const s = slots[key];
  if (!s) return '';
  if (s.en && s.en.trim()) return s.en.trim();
  return s.value.trim();
}

function pickZh(slots: AllSlotsState, key: UiSlotKey): string {
  return slots[key]?.value?.trim() || '';
}

/**
 * 偵測容易造成多格切割、漫畫框或拼貼裂解的鏡頭／構圖片段
 */
const MULTI_PANEL_REGEX =
  /simultaneous vignettes|split-screen|diptych|comic panels|multi-pane|knolling grid|three consecutive beat/i;

function sanitizeCameraForUnifiedScene(cameraEn: string): {
  text: string;
  wasUnified: boolean;
} {
  if (!cameraEn) return { text: '', wasUnified: false };
  if (MULTI_PANEL_REGEX.test(cameraEn)) {
    return {
      text: 'a single unified cohesive cinematic frame with natural atmospheric depth and clear focal breathing room',
      wasUnified: true,
    };
  }
  return { text: cameraEn, wasUnified: false };
}

function buildConceptSummary(
  input: CompileShortPromptInput
): { subjectLine: string; environmentHint: string } {
  const {
    workbenchMode,
    engineId,
    slots,
    wildcardEnabled,
    wildcardFusionMode,
    langMode,
    styleMode,
    unblockAnchor,
  } = input;

  const isAtmospheric = styleMode === 'atmospheric_scene';

  if (workbenchMode === 'unblock') {
    const anchor = unblockAnchor.trim();
    const wc = wildcardEnabled ? pickZh(slots, 'wildcard') : '';
    const constraint = pickZh(slots, 'unblock_constraint');
    if (langMode === 'en_only') {
      return {
        subjectLine:
          '[Insert your concise English visual scene grounded in your existing project anchor, quietly disrupted by one symbolic anomaly]',
        environmentHint:
          'a cohesive atmospheric environment rooted in your existing project world',
      };
    }
    const parts: string[] = [];
    if (anchor) parts.push(`既定專案核心（${anchor}）`);
    if (wc) parts.push(`靜默融入的關鍵異物（${wc}）`);
    if (constraint) parts.push(`視覺翻轉約束（${constraint}）`);
    return {
      subjectLine: isAtmospheric
        ? `a silent poetic visual metaphor evoking: ${parts.join(' + ') || '請於左側輸入既有專案錨點'} — express this purely through quiet staging, light, posture, and symbolic objects without writing any words`
        : parts.join('；') || '請於左側輸入既有專案錨點以自動組裝主體',
      environmentHint: '統一連貫、充滿空間留白與敘事線索的風格化場景',
    };
  }

  const engine =
    CORE_ENGINES.find((e) => e.id === engineId) ?? CORE_ENGINES[0];

  if (langMode === 'en_only') {
    const wcHint = wildcardEnabled
      ? wildcardFusionMode === 'literal'
        ? ', quietly contrasted by one unexpected everyday anomaly prop kept in its real mundane form'
        : ', incorporating one symbolic anomaly prop seamlessly crafted in the world material'
      : '';
    return {
      subjectLine: `[Insert one unified visual moment inspired by your ${engine.englishName} concept${wcHint}]`,
      environmentHint:
        'an evocative, unified atmospheric setting with quiet environmental-storytelling details and open breathing room',
    };
  }

  // 中英混排主體：在「純無字單一意境」模式下明確指示轉譯成無聲意境畫面，絕不印字或畫成圖解
  const engineVals = engine.slots
    .map((s) => pickZh(slots, s.key))
    .filter(Boolean);
  const wcVal = wildcardEnabled ? pickZh(slots, 'wildcard') : '';

  if (isAtmospheric) {
    const conceptCore = engineVals.join(' / ');
    const wcPart = wcVal
      ? wildcardFusionMode === 'literal'
        ? `，並讓「${wcVal}」作為安靜卻突兀的實體焦點道具置於場景中`
        : `，並將「${wcVal}」以世界觀媒材自然融入場景道具之中`
      : '';
    return {
      subjectLine: `a single quiet, poetic visual moment translating this story seed into pure silent imagery (${conceptCore}${wcPart}) — evoke the emotion and metaphor solely through environment, light, silence, and body language, never as an infographic or diagram`,
      environmentHint:
        'a single unified atmospheric space with coherent architecture, natural depth, and generous poetic negative space',
    };
  }

  const wcClause = wcVal
    ? wildcardFusionMode === 'literal'
      ? `，畫面中突兀且原封不動地闖入「${wcVal}」`
      : `，並將「${wcVal}」以世界觀材質同化融入其中`
    : '';

  return {
    subjectLine: `${engineVals.join('；')}${wcClause}`,
    environmentHint: '充滿環境敘事物件與物理痕跡的風格化現場',
  };
}

/**
 * V2.2 一鍵直出短 Prompt 編譯器（免經 LLM）：
 * - 預設 `atmospheric_scene`（純無字單一意境）：
 *   1. 強制單一完整全幅無邊界構圖 + 零文字/零中文/零箭頭/零切格約束
 *   2. 納入 `av_mood_atmosphere` 感覺與意境氛圍
 *   3. 自動避開易出字的標籤載體與多格切割鏡頭，徹底根治海報大字與畫面割裂
 * - 絕不輸出任何詞條的私密 note，遊戲模式自動排除 av_target_canvas。
 */
export function compileShortImagePrompt(
  input: CompileShortPromptInput
): ShortPromptResult {
  const {
    slots,
    avEnabled,
    canvasEnabled,
    compTwistEnabled,
    mediaMode,
    gameSubMode,
    imageToolTarget,
    langMode,
    styleMode,
  } = input;

  const toolMeta =
    IMAGE_TOOL_META.find((t) => t.id === imageToolTarget) ?? IMAGE_TOOL_META[0];

  const isGame = mediaMode === 'game';
  const isAtmospheric = styleMode === 'atmospheric_scene';

  // 在「純無字單一意境」模式下，自動略過容易觸發大字與邊框的標籤／海報載體
  const includeTargetCanvas =
    avEnabled && !isGame && canvasEnabled && !isAtmospheric;
  const includeCompTwist = avEnabled && compTwistEnabled;

  const moodEn = avEnabled ? pickEn(slots, 'av_mood_atmosphere') : '';
  const styleEn = avEnabled ? pickEn(slots, 'av_visual_style') : '';
  const lightingEn = avEnabled ? pickEn(slots, 'av_lighting_aesthetic') : '';
  const colorEn = avEnabled ? pickEn(slots, 'av_color_ratio') : '';
  const rawCameraEn = avEnabled ? pickEn(slots, 'av_camera') : '';
  const audioEn = avEnabled ? pickEn(slots, 'av_audio') : '';
  const canvasEn = includeTargetCanvas ? pickEn(slots, 'av_target_canvas') : '';
  const rawCompEn = includeCompTwist ? pickEn(slots, 'av_comp_twist') : '';

  const cameraChecked = isAtmospheric
    ? sanitizeCameraForUnifiedScene(rawCameraEn)
    : { text: rawCameraEn, wasUnified: false };
  const compChecked =
    isAtmospheric && rawCompEn
      ? sanitizeCameraForUnifiedScene(rawCompEn)
      : { text: rawCompEn, wasUnified: false };

  const cameraEn = cameraChecked.text;
  const compEn = compChecked.wasUnified ? '' : compChecked.text;

  const { subjectLine, environmentHint } = buildConceptSummary(input);

  const notices: string[] = [];
  if (isGame && gameSubMode === 'mechanics') {
    notices.push(
      '目前處於「遊戲・純碰玩法機制」模式，建議切換至「圖像專家模式」或「玩法 × 美術雙核碰撞」以獲得完整視聽短 Prompt。'
    );
  } else if (!avEnabled) {
    notices.push(
      '目前「反寫實專家視聽公式」為關閉狀態，開啟後即可自動填入感覺氛圍、畫風、光影與色彩比例。'
    );
  }
  if (isAtmospheric && canvasEnabled && !isGame) {
    notices.push(
      '「純無字單一意境」模式已自動略過易印出大字／邊框的用途載體；若想做海報或黑膠封面，可切換右側為「實驗與載體」。'
    );
  }
  if (cameraChecked.wasUnified || compChecked.wasUnified) {
    notices.push(
      '偵測到多格／分鏡型鏡頭詞條，「純無字單一意境」已自動替換為單一完整構圖以防畫面被切割。'
    );
  }
  const notice = notices.length > 0 ? notices.join(' ') : undefined;

  const pureSceneConstraint =
    'Pure full-bleed borderless single unified scene illustration with natural atmospheric breathing room. Strictly zero text, zero Chinese or English typography, zero titles, zero labels, zero callout arrows, zero decorative borders, and zero split-screen or multi-panel boxes.';

  // 1. Nano Banana (2.1 / Pro)：流暢藝術總監場景敘事段 + 正向媒材壓制與純無字意境鎖
  if (imageToolTarget === 'nano_banana') {
    const sentences: string[] = [];

    if (canvasEn) {
      sentences.push(`An art-directed ${canvasEn} depicting ${subjectLine}.`);
    } else {
      sentences.push(
        `A single cohesive, full-bleed borderless atmospheric illustration depicting ${subjectLine}.`
      );
    }

    if (moodEn) {
      sentences.push(`The emotional atmosphere radiates ${moodEn}.`);
    }

    const framingParts = [cameraEn, compEn].filter(Boolean);
    if (framingParts.length > 0) {
      sentences.push(`Framed as one unified composition with ${framingParts.join(', featuring ')}.`);
    }

    if (styleEn) {
      sentences.push(`Crafted consistently in ${styleEn}.`);
    }

    const moodParts: string[] = [];
    if (lightingEn) moodParts.push(`illuminated by ${lightingEn}`);
    if (colorEn) moodParts.push(`governed by a harmonious palette of ${colorEn}`);
    if (moodParts.length > 0) {
      sentences.push(`The scene is ${moodParts.join(', and ')}.`);
    }

    if (audioEn) {
      sentences.push(`Visual rhythm channels ${audioEn}.`);
    }

    if (isAtmospheric) {
      sentences.push(
        `${pureSceneConstraint} Rendered with authentic tactile surface craft and visible handmade texture throughout, preserving a committed non-photorealistic stylized aesthetic.`
      );
    } else {
      sentences.push(
        'Rendered with authentic tactile surface craft, deliberate graphic shapes, and visible handmade texture throughout, preserving a committed non-photorealistic stylized aesthetic.'
      );
    }

    return {
      toolLabel: toolMeta.label,
      langMode,
      promptText: sentences.join(' '),
      notice,
    };
  }

  // 2. GPT Image 2 (含 2.5)：嚴格 5 段結構順序 + 獨立一行 Constraints
  if (imageToolTarget === 'gpt_image_2') {
    const deliverableParts = [
      canvasEn ||
        'full-bleed borderless single-scene atmospheric concept illustration',
      cameraEn,
      compEn,
    ].filter(Boolean);

    const styleParts = [
      moodEn ? `Mood & Atmosphere: ${moodEn}` : '',
      styleEn ? `Medium & Style: ${styleEn}` : '',
      lightingEn ? `Lighting Aesthetic: ${lightingEn}` : '',
      colorEn ? `Color Ratio: ${colorEn}` : '',
      audioEn ? `Synesthetic Rhythm: ${audioEn}` : '',
    ].filter(Boolean);

    const constraintLine = isAtmospheric
      ? `Constraints: ${pureSceneConstraint} Commit strictly to the specified stylized physical medium, cohesive single-frame composition, tactile hand-crafted surface texture, and exact color ratios while maintaining an authentic non-photorealistic illustrated look.`
      : `Constraints: Commit strictly to the specified stylized physical medium, crisp graphic readability, tactile hand-crafted surface texture, and exact color area ratios while maintaining an authentic non-photorealistic illustrated look.`;

    const lines: string[] = [
      `[Deliverable & Framing] ${deliverableParts.join('; ')}.`,
      `[Environment & Setting] ${environmentHint}.`,
      `[Subject & Action] ${subjectLine}.`,
      `[Style, Mood, Lighting & Color] ${
        styleParts.length > 0
          ? styleParts.join('. ') + '.'
          : 'Distinctive handcrafted non-photorealistic illustration with intentional emotional mood and color hierarchy.'
      }`,
      constraintLine,
    ];

    return {
      toolLabel: toolMeta.label,
      langMode,
      promptText: lines.join('\n\n'),
      notice,
    };
  }

  // 3. 通用自然語言
  const generalBlocks: string[] = [];
  generalBlocks.push(
    `Format: ${canvasEn || 'Full-bleed borderless single unified atmospheric illustration'}`
  );
  if (moodEn) generalBlocks.push(`Mood & Atmosphere: ${moodEn}`);
  generalBlocks.push(`Scene & Subject: ${subjectLine}`);
  if (cameraEn || compEn) {
    generalBlocks.push(
      `Camera & Composition: ${[cameraEn, compEn].filter(Boolean).join('; ')}`
    );
  }
  if (styleEn) generalBlocks.push(`Visual Medium: ${styleEn}`);
  if (lightingEn) generalBlocks.push(`Lighting: ${lightingEn}`);
  if (colorEn) generalBlocks.push(`Color Palette Ratio: ${colorEn}`);
  if (audioEn) generalBlocks.push(`Atmosphere & Visual Cadence: ${audioEn}`);
  generalBlocks.push(
    isAtmospheric
      ? `Aesthetic Direction: ${pureSceneConstraint} Committed tactile non-photorealistic stylized artwork.`
      : 'Aesthetic Direction: Committed tactile non-photorealistic stylized artwork with strong focal hierarchy and deliberate handmade surface character.'
  );

  return {
    toolLabel: toolMeta.label,
    langMode,
    promptText: generalBlocks.join('\n'),
    notice,
  };
}
