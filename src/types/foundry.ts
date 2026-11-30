export type EngineId =
  | 'whatif'
  | 'dilemma'
  | 'philosophy'
  | 'worldbuilding'
  | 'sensory';

export type SlotKey =
  // 假設引擎 (What-If)
  | 'whatif_law'
  | 'whatif_twist'
  | 'whatif_group'
  // 代價引擎 (Dilemma)
  | 'dilemma_benefit'
  | 'dilemma_cost'
  | 'dilemma_trigger'
  // 大哉問引擎 (Philosophy)
  | 'phil_premise'
  | 'phil_vessel'
  | 'phil_pressure'
  // 世界觀引擎 (Worldbuilding)
  | 'world_tone'
  | 'world_core'
  | 'world_anomaly'
  // 感官情緒引擎 (Sensory/Mood)
  | 'sensory_state'
  | 'sensory_setting'
  | 'sensory_limit'
  // Wildcard 破壞槽
  | 'wildcard'
  // 專家視聽公式
  | 'av_camera'
  | 'av_lighting'
  | 'av_color'
  | 'av_audio';

export type MediaMode = 'image' | 'game' | 'concept';

export type InteractionMode = 'interview' | 'direct';

export interface SlotDefinition {
  key: SlotKey;
  label: string;
  shortHint: string;
  group: 'engine' | 'wildcard' | 'av';
  engineId?: EngineId;
}

export interface EngineDefinition {
  id: EngineId;
  name: string;
  englishName: string;
  summary: string;
  slots: [SlotDefinition, SlotDefinition, SlotDefinition];
}

export type WordbankData = Record<SlotKey, string[]>;

export interface SlotState {
  value: string;
  locked: boolean;
  isEdited: boolean;
}

export type AllSlotsState = Record<SlotKey, SlotState>;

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
