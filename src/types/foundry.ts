export type EngineId =
  | 'whatif'
  | 'dilemma'
  | 'philosophy'
  | 'worldbuilding'
  | 'sensory';

export type VisualStylePoolKey =
  | 'av_style_2d'
  | 'av_style_print'
  | 'av_style_3d'
  | 'av_style_craft';

export type SlotKey =
  // 1. 假設引擎 (What-If)
  | 'whatif_law'
  | 'whatif_twist'
  | 'whatif_group'
  // 2. 代價引擎 (Dilemma)
  | 'dilemma_benefit'
  | 'dilemma_cost'
  | 'dilemma_trigger'
  // 3. 大哉問引擎 (Philosophy)
  | 'phil_premise'
  | 'phil_vessel'
  | 'phil_pressure'
  // 4. 世界觀引擎 (Worldbuilding)
  | 'world_tone'
  | 'world_core'
  | 'world_anomaly'
  // 5. 感官情緒引擎 (Sensory/Mood)
  | 'sensory_state'
  | 'sensory_setting'
  | 'sensory_limit'
  // 6. Wildcard 破壞槽
  | 'wildcard'
  // 7. 反寫實專家視聽公式
  | 'av_mood_atmosphere'
  | 'av_camera'
  | VisualStylePoolKey
  | 'av_lighting_aesthetic'
  | 'av_color_ratio'
  | 'av_audio'
  | 'av_target_canvas'
  | 'av_comp_twist'
  // 8. 遊戲模式玩法機制 3 槽
  | 'game_verb'
  | 'game_rule'
  | 'game_loop_risk'
  // 9. 卡關破冰模式專屬破局約束牌
  | 'unblock_constraint';

/**
 * UI 上顯示的槽位鍵值：除了所有詞庫 SlotKey 之外，
 * 視覺畫風 4 大子池在主介面上合併為單一虛擬槽位 `av_visual_style`。
 */
export type UiSlotKey = SlotKey | 'av_visual_style';

export type WorkbenchMode = 'genesis' | 'unblock';

export type UnblockCategory = 'visual' | 'gameplay' | 'narrative';

export type WildcardFusionMode = 'literal' | 'assimilate';

export type MediaMode = 'image' | 'game' | 'concept';

export type GameSubMode = 'mechanics' | 'art' | 'hybrid';

export type ImageToolTarget = 'nano_banana' | 'gpt_image_2' | 'general';

export type InteractionMode = 'interview' | 'direct';

export type ShortPromptLangMode = 'en_only' | 'mixed_zh_en';

export type ShortPromptStyleMode = 'atmospheric_scene' | 'experimental_collision';

export interface CuratedStylePreset {
  id: string;
  name: string;
  tag: string;
  moodIndex: number;
  stylePool: VisualStylePoolKey;
  styleIndex: number;
  lightingIndex: number;
  colorIndex: number;
  cameraIndex: number;
}

/**
 * V2.1 雙語詞條物件結構（向下相容 V1 純字串 string）
 * - zh: 繁體中文（台灣慣用語）主詞條
 * - en: 精準簡短英文渲染描述（供一鍵直出短 Prompt 使用）
 * - note: 私密出處備忘（僅於 UI 小字顯示防失憶，絕對不編譯進任何 Prompt 輸出）
 */
export interface WordbankEntryObject {
  zh: string;
  en?: string;
  note?: string;
}

export type WordbankEntry = string | WordbankEntryObject;

export type WordbankData = Record<SlotKey, WordbankEntry[]>;

export interface SlotDefinition {
  key: SlotKey;
  label: string;
  shortHint: string;
  group: 'engine' | 'wildcard' | 'av' | 'av_style' | 'game' | 'unblock';
  engineId?: EngineId;
  suggestEnglish?: boolean;
}

export interface EngineDefinition {
  id: EngineId;
  name: string;
  englishName: string;
  summary: string;
  slots: [SlotDefinition, SlotDefinition, SlotDefinition];
}

export interface SlotState {
  value: string;
  en?: string;
  note?: string;
  locked: boolean;
  isEdited: boolean;
  sourcePoolKey?: SlotKey;
}

export type AllSlotsState = Record<UiSlotKey, SlotState>;

export interface HistorySnapshot {
  workbenchMode: WorkbenchMode;
  engineId: EngineId;
  slots: AllSlotsState;
  activeStylePools: VisualStylePoolKey[];
  gameSubMode: GameSubMode;
  unblockCategory: UnblockCategory;
  unblockExtraSlot: UiSlotKey;
}

export interface CompiledPromptBlock {
  id: string;
  title: string;
  subtitle: string;
  content: string;
}

export interface CompiledPromptResult {
  blocks: CompiledPromptBlock[];
  fullText: string;
}

export interface ShortPromptResult {
  toolLabel: string;
  langMode: ShortPromptLangMode;
  promptText: string;
  notice?: string;
}
