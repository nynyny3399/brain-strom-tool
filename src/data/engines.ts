import {
  CuratedStylePreset,
  EngineDefinition,
  GameSubMode,
  ImageToolTarget,
  SlotDefinition,
  SlotKey,
  UiSlotKey,
  UnblockCategory,
  VisualStylePoolKey,
  WildcardFusionMode,
} from '../types/foundry';

export const CORE_ENGINES: EngineDefinition[] = [
  {
    id: 'whatif',
    name: '假設引擎',
    englishName: 'What-If',
    summary: '扭轉一條習以為常的日常或物理法則，觀察最先崩潰的特定群體。',
    slots: [
      {
        key: 'whatif_law',
        label: '日常／自然法則',
        shortHint: '原本理所當然運作的物理規則、生理反應或社會默契',
        group: 'engine',
        engineId: 'whatif',
      },
      {
        key: 'whatif_twist',
        label: '突變或反轉方式',
        shortHint: '法則突然失效、逆轉、產生延遲或附帶詭異條件',
        group: 'engine',
        engineId: 'whatif',
      },
      {
        key: 'whatif_group',
        label: '首當其衝的特定群體',
        shortHint: '生活或生計高度依賴這條法則而瞬間失序的一群人',
        group: 'engine',
        engineId: 'whatif',
      },
    ],
  },
  {
    id: 'dilemma',
    name: '代價引擎',
    englishName: 'Dilemma',
    summary: '給出無法抗拒的好處，綁定一個殘酷或荒謬的必要代價與觸發情境。',
    slots: [
      {
        key: 'dilemma_benefit',
        label: '極度誘人的能力／好處',
        shortHint: '能解決痛點、帶來巨大權力或救贖的具體利益',
        group: 'engine',
        engineId: 'dilemma',
      },
      {
        key: 'dilemma_cost',
        label: '怪異或殘酷的必要代價',
        shortHint: '每次動用都必須支付的身體、記憶、尊嚴或物質損耗',
        group: 'engine',
        engineId: 'dilemma',
      },
      {
        key: 'dilemma_trigger',
        label: '無法迴避的觸發情境',
        shortHint: '逼得當事人明知代價慘重卻仍不得不出手的現場',
        group: 'engine',
        engineId: 'dilemma',
      },
    ],
  },
  {
    id: 'philosophy',
    name: '大哉問引擎',
    englishName: 'Philosophy',
    summary: '將抽象命題硬塞進實體物件或市井職業中，再施加極端環境壓力。',
    slots: [
      {
        key: 'phil_premise',
        label: '抽象哲學命題',
        shortHint: '直指記憶、責任、真實性、所有權或存在的尖銳叩問',
        group: 'engine',
        engineId: 'philosophy',
      },
      {
        key: 'phil_vessel',
        label: '被迫具象化成的實體物件／職業',
        shortHint: '承載這個命題的日常器具、場所或基層工作人員',
        group: 'engine',
        engineId: 'philosophy',
      },
      {
        key: 'phil_pressure',
        label: '極端環境壓力',
        shortHint: '倒數計時、資源枯竭或制度荒謬帶來的迫切考驗',
        group: 'engine',
        engineId: 'philosophy',
      },
    ],
  },
  {
    id: 'worldbuilding',
    name: '世界觀引擎',
    englishName: 'Worldbuilding',
    summary: '以資源或禁忌建立文明運作邏輯，再丟入一個破壞秩序的異常現象。',
    slots: [
      {
        key: 'world_tone',
        label: '環境／文明基調',
        shortHint: '具體的地理氣候、建築質地與社會行政運作樣貌',
        group: 'engine',
        engineId: 'worldbuilding',
      },
      {
        key: 'world_core',
        label: '整個社會圍繞的核心資源或禁忌',
        shortHint: '決定階級、貨幣、法律與生死的關鍵物質或鐵律',
        group: 'engine',
        engineId: 'worldbuilding',
      },
      {
        key: 'world_anomaly',
        label: '一個格格不入的異常現象',
        shortHint: '正在侵蝕或嘲弄這套社會秩序的具體異象',
        group: 'engine',
        engineId: 'worldbuilding',
      },
    ],
  },
  {
    id: 'sensory',
    name: '感官情緒引擎',
    englishName: 'Sensory / Mood',
    summary: '把極端生理感受塞進反差強烈的日常場域，並鎖死時間或空間。',
    slots: [
      {
        key: 'sensory_state',
        label: '極端生理感官或情緒',
        shortHint: '強烈到幾乎讓身體失控的觸覺、聽覺或心理臨界狀態',
        group: 'engine',
        engineId: 'sensory',
      },
      {
        key: 'sensory_setting',
        label: '強烈反差的日常場域',
        shortHint: '理應無聊、明亮、體面或充滿煙火氣的生活空間',
        group: 'engine',
        engineId: 'sensory',
      },
      {
        key: 'sensory_limit',
        label: '時間或空間上的封閉限制',
        shortHint: '讓角色無法逃離、必須正面承受的具體物理或倒數約束',
        group: 'engine',
        engineId: 'sensory',
      },
    ],
  },
];

export const WILDCARD_SLOT: SlotDefinition = {
  key: 'wildcard',
  label: '強制異物／荒謬變數',
  shortHint: '丟入八竿子打不著的具體物件、人物或異常事件，製造強烈創意撞擊',
  group: 'wildcard',
};

export const WILDCARD_FUSION_META: Array<{
  id: WildcardFusionMode;
  label: string;
  description: string;
}> = [
  {
    id: 'literal',
    label: '死守原物（荒謬碰撞）',
    description: '異物必須保持原始日常材質與荒謬外型，不可魔改，強迫用因果硬圓。',
  },
  {
    id: 'assimilate',
    label: '世界觀轉譯（材質同化）',
    description: '允許異物被世界觀的工藝、材質與制度同化轉生，但保留核心荒謬功能。',
  },
];

export const VISUAL_STYLE_POOLS: Array<{
  key: VisualStylePoolKey;
  label: string;
  shortLabel: string;
  shortHint: string;
}> = [
  {
    key: 'av_style_2d',
    label: '2D 繪畫插畫',
    shortLabel: '2D 繪畫插畫',
    shortHint: '水粉厚塗、沾水筆線條、水彩滲色、蛋彩、炭筆等手工繪畫媒材',
  },
  {
    key: 'av_style_print',
    label: '平面設計與印刷版畫',
    shortLabel: '平面印刷版畫',
    shortHint: 'Risograph 孔版錯位、木刻版畫、銅版蝕刻、絹印海報與復古拼貼',
  },
  {
    key: 'av_style_3d',
    label: '風格化 3D／獨立遊戲',
    shortLabel: '風格化 3D',
    shortHint: '低多邊形復古貼圖、手繪漫反射模型、等距平面著色、賽璐珞渲染',
  },
  {
    key: 'av_style_craft',
    label: '實體手作超現實',
    shortLabel: '實體手作',
    shortHint: '定格黏土指紋、多層透光剪紙劇場、針氈羊毛、木偶微縮實景',
  },
];

export const VISUAL_STYLE_POOL_SLOTS: SlotDefinition[] = VISUAL_STYLE_POOLS.map(
  (pool) => ({
    key: pool.key,
    label: `視覺畫風・${pool.label}`,
    shortHint: pool.shortHint,
    group: 'av_style',
    suggestEnglish: true,
  })
);

export const AV_CORE_SLOTS: SlotDefinition[] = [
  {
    key: 'av_mood_atmosphere',
    label: '感覺與意境氛圍',
    shortHint: '決定整張畫面的情緒溫度、詩意留白與心理空氣感（如靜謐寂寥、懷舊憂傷、冷幽默懸疑）',
    group: 'av',
    suggestEnglish: true,
  },
  {
    key: 'av_camera',
    label: '鏡頭與空間關係',
    shortHint: '構圖壓迫感、光學鏡頭畸變、風格化透視與主客體空間距離',
    group: 'av',
    suggestEnglish: true,
  },
  {
    key: 'av_lighting_aesthetic',
    label: '風格化光影美感設計',
    shortHint: '去作品名化的反寫實光影語言、硬邊切光、彩色陰影與情緒光動機',
    group: 'av',
    suggestEnglish: true,
  },
  {
    key: 'av_color_ratio',
    label: '色彩面積比例策略',
    shortHint: '明確主副色百分比分配、高張力撞色與極端低彩／點綴色控制',
    group: 'av',
    suggestEnglish: true,
  },
  {
    key: 'av_audio',
    label: '聽覺地景與節奏',
    shortHint: '環境底噪、物理摩擦細節、反常停頓與聲響節拍（圖像模式會通感轉譯）',
    group: 'av',
    suggestEnglish: true,
  },
];

export const AV_OPTIONAL_SLOTS: SlotDefinition[] = [
  {
    key: 'av_target_canvas',
    label: '用途載體（Deliverable）',
    shortHint: '黑膠封面、獨立遊戲主視覺、印刷海報、繪本跨頁等具體成品載體（遊戲模式自動隱藏）',
    group: 'av',
    suggestEnglish: true,
  },
  {
    key: 'av_comp_twist',
    label: '進階構圖巧思',
    shortHint: '畫中畫嵌套、分鏡破格、極端負空間、視線導引陷阱等進階構圖手法',
    group: 'av',
    suggestEnglish: true,
  },
];

export const GAME_MECHANICS_SLOTS: SlotDefinition[] = [
  {
    key: 'game_verb',
    label: '核心動詞與操作限制',
    shortHint: '玩家每 10 秒不斷重複的關鍵操作與刻意施加的手感／輸入約束',
    group: 'game',
  },
  {
    key: 'game_rule',
    label: '反直覺系統規則',
    shortHint: '顛覆常規遊戲慣性的底層互動邏輯、碰撞法則或狀態反轉機制',
    group: 'game',
  },
  {
    key: 'game_loop_risk',
    label: '資源與風險循環張力',
    shortHint: '逼迫玩家在貪心收益與致命代價之間反覆押注的動態風險迴圈',
    group: 'game',
  },
];

export const UNBLOCK_CONSTRAINT_SLOT: SlotDefinition = {
  key: 'unblock_constraint',
  label: '破局約束牌（Oblique 干擾）',
  shortHint: '打破慣性思維的手術刀約束，強迫既有專案從意想不到的角度翻轉',
  group: 'unblock',
};

export const ALL_SLOT_DEFINITIONS: SlotDefinition[] = [
  ...CORE_ENGINES.flatMap((engine) => engine.slots),
  WILDCARD_SLOT,
  ...AV_CORE_SLOTS,
  ...VISUAL_STYLE_POOL_SLOTS,
  ...AV_OPTIONAL_SLOTS,
  ...GAME_MECHANICS_SLOTS,
  UNBLOCK_CONSTRAINT_SLOT,
];

export const SLOT_DEFINITION_MAP: Record<SlotKey, SlotDefinition> =
  ALL_SLOT_DEFINITIONS.reduce(
    (acc, slot) => {
      acc[slot.key] = slot;
      return acc;
    },
    {} as Record<SlotKey, SlotDefinition>
  );

export const MEDIA_MODE_META = [
  {
    id: 'image' as const,
    icon: '🎨',
    title: '圖像專家模式',
    shortTitle: '圖像專家',
    description: '反寫實視覺隱喻轉譯，支援 Nano Banana 與 GPT Image 2 精準適配與直出短 Prompt',
  },
  {
    id: 'game' as const,
    icon: '🕹️',
    title: '網頁遊戲 Prototype 專家模式',
    shortTitle: '網頁遊戲 Prototype',
    description: '玩法 × 美術雙核引擎，可單碰白盒機制或雙核碰撞產出單檔可玩 HTML5 原型',
  },
  {
    id: 'concept' as const,
    icon: '🧠',
    title: '純概念破冰模式（未定媒介）',
    shortTitle: '純概念破冰',
    description: '專注將荒謬種子硬圓成震撼核心概念，再由 AI 診斷最適合媒介',
  },
];

export const GAME_SUBMODE_META: Array<{
  id: GameSubMode;
  icon: string;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'mechanics',
    icon: '⚙️',
    label: '純碰玩法機制',
    shortDesc: '僅啟用玩法 3 槽 + Wildcard，專心打磨白盒原型與核心動詞',
  },
  {
    id: 'art',
    icon: '🎨',
    label: '純定美術與世界觀',
    shortDesc: '僅啟用五大敘事引擎 + 反寫實視聽公式，鎖定美術風格與世界基調',
  },
  {
    id: 'hybrid',
    icon: '🔥',
    label: '玩法 × 美術雙核碰撞',
    shortDesc: '同時啟用玩法 3 槽 + 視聽公式，強制產出一句話核心循環、48h Playtest 問題與手感魔改包',
  },
];

export const IMAGE_TOOL_META: Array<{
  id: ImageToolTarget;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'nano_banana',
    label: 'Nano Banana（2.1 / Pro）',
    badge: 'Nano Banana',
    description: '流暢藝術總監場景敘事段 + 正向媒材壓制句（禁用無效 Negative Prompt）',
  },
  {
    id: 'gpt_image_2',
    label: 'GPT Image 2（含 2.5）',
    badge: 'GPT Image 2',
    description: '嚴格結構順序：載體與構圖 → 環境背景 → 主體動作 → 媒材光影色彩 → 獨立一行 Constraints',
  },
  {
    id: 'general',
    label: '通用自然語言',
    badge: '通用自然語言',
    description: '清晰分段的跨工具反寫實自然語言美術指導',
  },
];

export const INTERACTION_MODE_META = [
  {
    id: 'interview' as const,
    code: '模式 A',
    title: '分層訪談深挖（預設）',
    description: '先給 2 個硬圓提案說服你 → 附選項的關鍵深挖訪談 → 輸入「拍板」輸出成品',
  },
  {
    id: 'direct' as const,
    code: '模式 B',
    title: '專家底層直推',
    description: '底層自我審查並打槍平庸套路後，直接產出完整提案與初版成品（附微調方向）',
  },
];

export const UNBLOCK_CATEGORY_META: Array<{
  id: UnblockCategory;
  icon: string;
  label: string;
  hint: string;
  defaultExtraSlot: UiSlotKey;
}> = [
  {
    id: 'visual',
    icon: '🎨',
    label: '視覺美術',
    hint: '畫面太普通、不夠有記憶點、風格陷入 AI 寫實糖水味',
    defaultExtraSlot: 'av_visual_style',
  },
  {
    id: 'gameplay',
    icon: '🕹️',
    label: '玩法機制',
    hint: '核心循環太無聊、缺乏張力或風險回報失衡',
    defaultExtraSlot: 'game_rule',
  },
  {
    id: 'narrative',
    icon: '📖',
    label: '劇情敘事',
    hint: '情節陷入老套、角色動機不夠痛或世界觀缺乏衝突焦點',
    defaultExtraSlot: 'av_audio',
  },
];

export const UNBLOCK_EXTRA_SLOT_OPTIONS: Array<{
  key: UiSlotKey;
  label: string;
  category: '視聽槽' | '玩法槽';
}> = [
  { key: 'av_mood_atmosphere', label: '感覺與意境氛圍', category: '視聽槽' },
  { key: 'av_visual_style', label: '反寫實視覺畫風（4子池）', category: '視聽槽' },
  { key: 'av_lighting_aesthetic', label: '風格化光影美感設計', category: '視聽槽' },
  { key: 'av_color_ratio', label: '色彩面積比例策略', category: '視聽槽' },
  { key: 'av_camera', label: '鏡頭與空間關係', category: '視聽槽' },
  { key: 'av_comp_twist', label: '進階構圖巧思', category: '視聽槽' },
  { key: 'av_audio', label: '聽覺地景與節奏', category: '視聽槽' },
  { key: 'game_verb', label: '核心動詞與操作限制', category: '玩法槽' },
  { key: 'game_rule', label: '反直覺系統規則', category: '玩法槽' },
  { key: 'game_loop_risk', label: '資源與風險循環張力', category: '玩法槽' },
];

export const CURATED_STYLE_PRESETS: CuratedStylePreset[] = [
  {
    id: 'misty_gouache_fable',
    name: '靜謐冷霧水粉寓言',
    tag: '2D 水粉 · 詩意孤寂',
    moodIndex: 0,
    stylePool: 'av_style_2d',
    styleIndex: 0,
    lightingIndex: 11,
    colorIndex: 0,
    cameraIndex: 11,
  },
  {
    id: 'warm_lamp_cobalt_book',
    name: '暖燈藍夜獨立繪本',
    tag: '2D 墨線水彩 · 溫柔懷舊',
    moodIndex: 1,
    stylePool: 'av_style_2d',
    styleIndex: 1,
    lightingIndex: 17,
    colorIndex: 9,
    cameraIndex: 9,
  },
  {
    id: 'riso_quiet_melancholy',
    name: '復古孔版寂寥詩意',
    tag: '印刷 Risograph · 疏離感',
    moodIndex: 3,
    stylePool: 'av_style_print',
    styleIndex: 0,
    lightingIndex: 12,
    colorIndex: 2,
    cameraIndex: 15,
  },
  {
    id: 'paper_cutout_theater',
    name: '微縮剪紙透光劇場',
    tag: '實體手作 · 童話懸疑',
    moodIndex: 5,
    stylePool: 'av_style_craft',
    styleIndex: 1,
    lightingIndex: 13,
    colorIndex: 13,
    cameraIndex: 25,
  },
  {
    id: 'pastel_dusk_solitude',
    name: '粉彩炭筆黃昏孤寂',
    tag: '2D 粉彩 · 餘溫憂鬱',
    moodIndex: 4,
    stylePool: 'av_style_2d',
    styleIndex: 2,
    lightingIndex: 15,
    colorIndex: 6,
    cameraIndex: 13,
  },
  {
    id: 'ligne_claire_deadpan',
    name: '清晰線條荒誕冷幽默',
    tag: '歐陸漫畫 · 秩序反差',
    moodIndex: 6,
    stylePool: 'av_style_2d',
    styleIndex: 4,
    lightingIndex: 4,
    colorIndex: 12,
    cameraIndex: 22,
  },
  {
    id: 'indie_handpainted_diorama',
    name: '手繪漫反射微縮世界',
    tag: '風格化 3D · 沉靜探索',
    moodIndex: 8,
    stylePool: 'av_style_3d',
    styleIndex: 1,
    lightingIndex: 9,
    colorIndex: 7,
    cameraIndex: 22,
  },
  {
    id: 'crimson_noir_suspense',
    name: '暗房紅黑心理懸疑',
    tag: '木刻版畫 · 極致張力',
    moodIndex: 2,
    stylePool: 'av_style_print',
    styleIndex: 1,
    lightingIndex: 2,
    colorIndex: 11,
    cameraIndex: 3,
  },
];

export const WORDBANK_MODAL_GROUPS: Array<{
  id: string;
  title: string;
  slotKeys: SlotKey[];
}> = [
  {
    id: 'engines',
    title: '五大核心概念引擎（15 槽）',
    slotKeys: CORE_ENGINES.flatMap((e) => e.slots.map((s) => s.key)),
  },
  {
    id: 'game',
    title: '遊戲玩法機制引擎（3 槽）',
    slotKeys: GAME_MECHANICS_SLOTS.map((s) => s.key),
  },
  {
    id: 'interference',
    title: '異物與破局干擾（2 槽）',
    slotKeys: ['wildcard', 'unblock_constraint'],
  },
  {
    id: 'av_styles',
    title: '反寫實視覺畫風子池（4 槽）',
    slotKeys: VISUAL_STYLE_POOLS.map((p) => p.key),
  },
  {
    id: 'av_core',
    title: '反寫實視聽、感覺與構圖（7 槽）',
    slotKeys: [
      'av_mood_atmosphere',
      'av_camera',
      'av_lighting_aesthetic',
      'av_color_ratio',
      'av_audio',
      'av_target_canvas',
      'av_comp_twist',
    ],
  },
];
