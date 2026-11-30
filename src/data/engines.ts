import { EngineDefinition, SlotDefinition, SlotKey } from '../types/foundry';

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

export const AV_SLOTS: SlotDefinition[] = [
  {
    key: 'av_camera',
    label: '鏡頭與空間關係',
    shortHint: '構圖壓迫感、光學鏡頭畸變與主客體空間距離',
    group: 'av',
  },
  {
    key: 'av_lighting',
    label: '光影與媒材質感',
    shortHint: '光源物理動機、表面顆粒、潮濕度與媒材肌理',
    group: 'av',
  },
  {
    key: 'av_color',
    label: '色彩張力策略',
    shortHint: '明確的主副色面積比例與視覺衝突對比關係',
    group: 'av',
  },
  {
    key: 'av_audio',
    label: '聽覺地景與節奏',
    shortHint: '環境底噪、物理摩擦細節、反常停頓與聲響節拍',
    group: 'av',
  },
];

export const ALL_SLOT_DEFINITIONS: SlotDefinition[] = [
  ...CORE_ENGINES.flatMap((engine) => engine.slots),
  WILDCARD_SLOT,
  ...AV_SLOTS,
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
    description: '底層視覺隱喻轉譯，產出專家級中英雙語生圖 Prompt 與構圖指導',
  },
  {
    id: 'game' as const,
    icon: '🕹️',
    title: '網頁遊戲 Prototype 專家模式',
    shortTitle: '網頁遊戲 Prototype',
    description: '反推獨特核心動詞與手感，產出單檔可玩 HTML5 + Web Audio 原型',
  },
  {
    id: 'concept' as const,
    icon: '🧠',
    title: '純概念破冰模式（未定媒介）',
    shortTitle: '純概念破冰',
    description: '專注將荒謬種子硬圓成震撼核心概念，再由 AI 診斷最適合媒介',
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
