import {
  CORE_ENGINES,
  GAME_MECHANICS_SLOTS,
  IMAGE_TOOL_META,
  SLOT_DEFINITION_MAP,
  UNBLOCK_CATEGORY_META,
  UNBLOCK_CONSTRAINT_SLOT,
  UNBLOCK_EXTRA_SLOT_OPTIONS,
  WILDCARD_FUSION_META,
  WILDCARD_SLOT,
} from '../data/engines';
import {
  AllSlotsState,
  CompiledPromptBlock,
  CompiledPromptResult,
  EngineId,
  GameSubMode,
  ImageToolTarget,
  InteractionMode,
  MediaMode,
  UiSlotKey,
  UnblockCategory,
  WildcardFusionMode,
  WorkbenchMode,
} from '../types/foundry';

export interface CompilePromptInput {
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
  interactionMode: InteractionMode;
  // Unblock 手術刀模式專用
  unblockAnchor: string;
  unblockCategory: UnblockCategory;
  unblockExtraSlotEnabled: boolean;
  unblockExtraSlot: UiSlotKey;
}

function getSlotValueSafe(slots: AllSlotsState, key: UiSlotKey): string {
  // 嚴格僅讀取 value（zh），絕不讀取或輸出 note
  return slots[key]?.value?.trim() || '（未填寫）';
}

function getUiSlotLabel(key: UiSlotKey): string {
  if (key === 'av_visual_style') return '反寫實視覺畫風';
  return SLOT_DEFINITION_MAP[key]?.label ?? key;
}

function buildWildcardConstitutionLines(
  wildcardEnabled: boolean,
  fusionMode: WildcardFusionMode
): string[] {
  if (!wildcardEnabled) return [];
  if (fusionMode === 'literal') {
    return [
      '',
      '🔥 Wildcard 融合鐵律【死守原物（荒謬碰撞）】：',
      '- 必須嚴格保持該強制異物的**原始日常材質、尺寸與荒謬外型**，禁止將它魔改、科技化或比喻成抽象概念。',
      '- 你必須用冷靜、嚴密的社會或物理因果鏈，硬圓「為什麼這個毫無道理的日常原物會卡在這個關鍵現場」。',
    ];
  }
  return [
    '',
    '🔥 Wildcard 融合鐵律【世界觀轉譯（材質同化）】：',
    '- 允許你將該強制異物的外殼材質、工藝與名稱，完全同化轉譯為符合當前世界觀與視覺風格的產物。',
    '- 但**嚴禁稀釋它的荒謬功能與行為本質**——觀者或玩家仍須一眼認出它原本荒誕的運作邏輯與記憶點。',
  ];
}

function compileUnblockProtocol(input: CompilePromptInput): CompiledPromptResult {
  const {
    slots,
    wildcardEnabled,
    wildcardFusionMode,
    unblockAnchor,
    unblockCategory,
    unblockExtraSlotEnabled,
    unblockExtraSlot,
    interactionMode,
  } = input;

  const categoryMeta =
    UNBLOCK_CATEGORY_META.find((c) => c.id === unblockCategory) ??
    UNBLOCK_CATEGORY_META[0];
  const anchorText =
    unblockAnchor.trim() ||
    '（尚未輸入既有專案錨點——請在上方文字框描述你做到一半卡關的專案現況、主角或核心玩法）';

  const seedLines: string[] = [
    `工作台模式：🔧 卡關破冰模式（Unblock 手術刀）`,
    `卡關類型診斷：${categoryMeta.icon} ${categoryMeta.label}（${categoryMeta.hint}）`,
    '',
    '【我的既有專案錨點（最高鎖定核心，嚴禁推翻重寫）】',
    anchorText,
    '',
    '【本次注入的精準干擾變因】',
    `- [${UNBLOCK_CONSTRAINT_SLOT.label}]：${getSlotValueSafe(slots, 'unblock_constraint')}`,
  ];

  if (wildcardEnabled) {
    const fusionMeta =
      WILDCARD_FUSION_META.find((m) => m.id === wildcardFusionMode) ??
      WILDCARD_FUSION_META[0];
    seedLines.push(
      `- [${WILDCARD_SLOT.label}｜${fusionMeta.label}]：${getSlotValueSafe(slots, 'wildcard')}`
    );
  }

  if (unblockExtraSlotEnabled) {
    const extraOpt = UNBLOCK_EXTRA_SLOT_OPTIONS.find(
      (o) => o.key === unblockExtraSlot
    );
    const label = extraOpt ? extraOpt.label : getUiSlotLabel(unblockExtraSlot);
    seedLines.push(`- [自選干擾槽・${label}]：${getSlotValueSafe(slots, unblockExtraSlot)}`);
  }

  const block1: CompiledPromptBlock = {
    id: 'seed',
    title: '【UNBLOCK SURGICAL PAYLOAD｜既有專案錨點與干擾手術刀】',
    subtitle: `${categoryMeta.icon} ${categoryMeta.label}破冰 · 精準干擾注入`,
    content: seedLines.join('\n'),
  };

  const block2Content = [
    '你現在不是從零發想，而是替一個做到一半卡關的真實專案進行**外科手術級破冰**。',
    '',
    '🔒 最高鎖死鐵律（違反即判定失敗）：',
    '1. **嚴禁推翻、重寫或稀釋使用者的【既有專案錨點】**！不可建議「不如改做成另一個題材」。',
    '2. 僅允許將上方 2～3 顆「精準干擾變因」像手術刀一樣切入既有架構的盲點，逼出意想不到的化學反應。',
    '3. ❌ 禁止使用「夢境／幻覺／平行宇宙／量子力學／象徵資本主義異化」等廉價藉口敷衍。',
    ...buildWildcardConstitutionLines(wildcardEnabled, wildcardFusionMode),
  ].join('\n');

  const block2: CompiledPromptBlock = {
    id: 'constitution',
    title: '【SURGICAL LOCK CONSTITUTION｜鎖死專案核心憲法】',
    subtitle: '保留原專案核心 · 禁止另起爐灶 · 精準干擾翻轉',
    content: block2Content,
  };

  const domainFocus =
    unblockCategory === 'visual'
      ? '聚焦在「視覺識別度、反寫實媒材張力、構圖焦點與環境敘事物件」，徹底拔除平庸糖水味。'
      : unblockCategory === 'gameplay'
        ? '聚焦在「核心動詞手感、反直覺規則張力與 10 秒風險回報循環」，讓玩法本身產生戲劇性。'
        : '聚焦在「因果代價鏈、角色利害衝突、反轉切口與高張力日常場景」，打破平淡套路。';

  const block3: CompiledPromptBlock = {
    id: 'framework',
    title: '【UNBLOCK EXPERT FRAMEWORK｜卡關破冰診斷架構】',
    subtitle: `${categoryMeta.icon} ${categoryMeta.label} 3 方向翻轉手術`,
    content: [
      `角色設定：專精「${categoryMeta.label}」的資深創意醫生與專案翻轉總監。`,
      '',
      '破冰推演重點：',
      `- ${domainFocus}`,
      '- 每個翻轉方案都必須具體回答三件事：**① 鎖死保留了原專案哪個靈魂 ② 干擾變因從哪個切口精準注入 ③ 為什麼這樣改能立刻打破原本的平庸卡點**。',
    ].join('\n'),
  };

  const block4Content =
    interactionMode === 'interview'
      ? [
          '請使用**繁體中文（台灣慣用語）**回覆，嚴格執行以下破冰流程：',
          '',
          '▶ 第 1 步（提出 3 個翻轉方案 — 立刻執行）：',
          '- 在**完全鎖死既有專案核心**的前提下，將上述干擾變因注入，提出 **3 個切入角度截然不同的翻轉方案（方案 A / B / C，各 120～180 字）**。',
          '- 結尾直接問我：哪一個方案最有「打通任督二脈」的感覺？或想把哪兩個方案的元素混搭？',
          '',
          '▶ 第 2 步（手術細節深挖 — 等我選定後執行）：',
          '- 針對我選定的方案提出 **2～3 個附帶 A / B / C 具體選項的關鍵取捨問題**。',
          '',
          '▶ 終極觸發指令【拍板】：',
          '- 當我輸入「**拍板**」，立刻停止討論，直接產出可直接落地的【既有專案改造執行清單】（含具體修改前後對照、關鍵 Prompt 或白盒測試規格）。',
        ].join('\n')
      : [
          '請全程使用**繁體中文（台灣慣用語）**，一次完成破冰推演並直接輸出：',
          '',
          '1. **一句話點破原專案可能的卡關盲點**（不超過 60 字，直白不客套）。',
          '2. **3 個鎖死原核心的具體翻轉方案（方案 A / B / C）**：每個方案皆須寫清保留項、干擾注入點與翻轉效果。',
          '3. **你最推薦首選方案的立即落地改造清單**：列出明天就能直接開工修改的 3～5 個具體步驟或短指令。',
        ].join('\n');

  const block4: CompiledPromptBlock = {
    id: 'protocol',
    title: '【INTERACTION PROTOCOL｜破冰協作協議】',
    subtitle:
      interactionMode === 'interview'
        ? '模式 A：3 翻轉方案破冰 → 精準深挖 → 拍板出改造清單'
        : '模式 B：直指盲點 + 3 翻轉方案 + 首選落地清單',
    content: block4Content,
  };

  const blocks = [block1, block2, block3, block4];
  const fullText = blocks
    .map((b) => `${b.title}\n${b.content}`)
    .join('\n\n==================================================\n\n');

  return { blocks, fullText };
}

export function compileProtocolPrompt(
  input: CompilePromptInput
): CompiledPromptResult {
  if (input.workbenchMode === 'unblock') {
    return compileUnblockProtocol(input);
  }

  const {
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
  } = input;

  const engine =
    CORE_ENGINES.find((e) => e.id === engineId) ?? CORE_ENGINES[0];

  const isGame = mediaMode === 'game';
  const includeNarrativeEngine = !isGame || gameSubMode === 'art';
  const includeGameMechanics =
    isGame && (gameSubMode === 'mechanics' || gameSubMode === 'hybrid');
  const includeAvFormula =
    avEnabled && (!isGame || gameSubMode === 'art' || gameSubMode === 'hybrid');
  // 鐵律：遊戲模式下 av_target_canvas 自動隱藏且絕不寫入藍圖
  const includeTargetCanvas = includeAvFormula && !isGame && canvasEnabled;
  const includeCompTwist = includeAvFormula && compTwistEnabled;

  // ===========================================================================
  // Block 1: SEED PAYLOAD
  // ===========================================================================
  const seedLines: string[] = [];

  if (includeNarrativeEngine) {
    seedLines.push(`核心概念引擎：${engine.name} (${engine.englishName})`);
    for (const slot of engine.slots) {
      seedLines.push(`- [${slot.label}]：${getSlotValueSafe(slots, slot.key)}`);
    }
  }

  if (includeGameMechanics) {
    if (seedLines.length > 0) seedLines.push('');
    seedLines.push(
      gameSubMode === 'hybrid'
        ? '遊戲玩法核心引擎（玩法 × 美術雙核碰撞）：'
        : '遊戲玩法核心引擎（純碰玩法機制・白盒原型）：'
    );
    for (const slot of GAME_MECHANICS_SLOTS) {
      seedLines.push(`- [${slot.label}]：${getSlotValueSafe(slots, slot.key)}`);
    }
  }

  if (wildcardEnabled) {
    const fusionMeta =
      WILDCARD_FUSION_META.find((m) => m.id === wildcardFusionMode) ??
      WILDCARD_FUSION_META[0];
    seedLines.push('');
    seedLines.push(`Wildcard 強制異物破壞槽（融合模式：${fusionMeta.label}）：`);
    seedLines.push(
      `- [${WILDCARD_SLOT.label}]：${getSlotValueSafe(slots, 'wildcard')}`
    );
  }

  if (includeAvFormula) {
    seedLines.push('');
    seedLines.push('反寫實專家視聽公式參數：');
    seedLines.push(
      `- [感覺與意境氛圍]：${getSlotValueSafe(slots, 'av_mood_atmosphere')}`
    );
    seedLines.push(
      `- [反寫實視覺畫風]：${getSlotValueSafe(slots, 'av_visual_style')}`
    );
    seedLines.push(
      `- [風格化光影美感設計]：${getSlotValueSafe(slots, 'av_lighting_aesthetic')}`
    );
    seedLines.push(
      `- [色彩面積比例策略]：${getSlotValueSafe(slots, 'av_color_ratio')}`
    );
    seedLines.push(
      `- [鏡頭與空間關係]：${getSlotValueSafe(slots, 'av_camera')}`
    );

    const audioVal = getSlotValueSafe(slots, 'av_audio');
    if (mediaMode === 'image') {
      seedLines.push(
        `- [聽覺地景與節奏]：${audioVal}\n  ↳ 【✨ 通感轉譯指令 (Synesthesia)】：目前為靜態圖像模式，請勿忽略此聽覺參數，務必將其轉譯為畫面的筆觸密度、線條張力、視覺噪訊、留白停頓節奏與空間壓迫感。`
      );
    } else {
      seedLines.push(`- [聽覺地景與節奏]：${audioVal}`);
    }

    if (includeTargetCanvas) {
      seedLines.push(
        `- [用途載體 Deliverable]：${getSlotValueSafe(slots, 'av_target_canvas')}`
      );
    }
    if (includeCompTwist) {
      seedLines.push(
        `- [進階構圖巧思]：${getSlotValueSafe(slots, 'av_comp_twist')}`
      );
    }
  }

  const seedBadges: string[] = [];
  if (includeNarrativeEngine) seedBadges.push(engine.name);
  if (includeGameMechanics)
    seedBadges.push(gameSubMode === 'hybrid' ? '玩法×美術雙核' : '玩法 3 槽');
  if (wildcardEnabled) seedBadges.push('Wildcard');
  if (includeAvFormula) seedBadges.push('反寫實視聽');

  const block1: CompiledPromptBlock = {
    id: 'seed',
    title: '【SEED PAYLOAD｜原始概念種子】',
    subtitle: seedBadges.join(' + '),
    content: seedLines.join('\n'),
  };

  // ===========================================================================
  // Block 2: ANTI-CLICHÉ CONSTITUTION
  // ===========================================================================
  const block2Content = [
    '請先承認：這是一顆粗糙、高摩擦力、甚至乍看荒謬不合理的隨機碰撞種子。',
    '你的最高評分標準不是「把每個元素硬塞進文字裡」，而是**「給出讓我徹底信服、甚至起雞皮疙瘩的具體理由」**。',
    '',
    '❌ 明文禁止使用以下廉價藉口圓場（只要出現即判定失敗）：',
    '1. 夢境／昏迷／植物人幻覺／精神分裂／死後世界／虛擬實境模擬／系統 Glitch。',
    '2. 用「量子力學／平行宇宙／魔法設定本來就這樣／外星黑科技／神秘古神力量」一筆帶過。',
    '3. 空泛的說教式隱喻（例如「這象徵現代資本主義的異化與都市人的孤獨」）。',
    '',
    '✅ 強制硬圓路徑（你的推演必須至少從以下兩項切入，不可偷懶）：',
    '1. 嚴密的內部因果鏈與真實的社會／經濟／物理代價（誰靠這件事套利、哪個公家機關負責蓋章、資源如何重新分配）。',
    '2. 極具衝擊力的具體感官細節（溫度、氣味、材質磨損、身體生理反應與環境痕跡）。',
    '3. 真實、自私、矛盾或脆弱的人性弱點（人在走投無路時的算計、體面與妥協）。',
    ...buildWildcardConstitutionLines(wildcardEnabled, wildcardFusionMode),
  ].join('\n');

  const block2: CompiledPromptBlock = {
    id: 'constitution',
    title: '【ANTI-CLICHÉ CONSTITUTION｜防偷懶說服憲法】',
    subtitle: wildcardEnabled
      ? `禁止夢境/量子藉口 · Wildcard ${wildcardFusionMode === 'literal' ? '死守原物' : '世界觀轉譯'}`
      : '禁止夢境/量子藉口 · 強制因果與人性硬圓',
    content: block2Content,
  };

  // ===========================================================================
  // Block 3: DOMAIN EXPERT FRAMEWORK
  // ===========================================================================
  let block3Subtitle = '';
  let block3Content = '';

  if (mediaMode === 'image') {
    const toolMeta =
      IMAGE_TOOL_META.find((t) => t.id === imageToolTarget) ??
      IMAGE_TOOL_META[0];
    block3Subtitle = `🎨 圖像專家模式 · ${toolMeta.label} 反寫實適配`;

    let toolDeliverableRules: string[] = [];
    if (imageToolTarget === 'nano_banana') {
      toolDeliverableRules = [
        '2. **Nano Banana（2.1 / Pro）專屬生圖 Prompt（英文流暢敘事段）**：',
        '   - 採用流暢的「藝術總監場景敘事段（Art Director Narrative Paragraph）」撰寫，嚴禁堆砌逗號碎標籤。',
        '   - **明文禁止列出無效的 Negative Prompt 清單（勿寫 `Negative Prompt:` 或 `--no`）**！必須改以**「正向媒材壓制句」**（明確描述真實物理畫材、筆觸、印刷網點或手作肌理）徹底鎖死反寫實美學，防止 AI 滑回 3D 寫實糖水圖。',
        '3. **多輪微調短指令包（3 組單一變數迭代指令）**：',
        '   - 嚴格採用**「先鎖定保留項，每次只改單一變數」**格式（例如：「保留目前畫風、色彩比例與人物站位，僅將鏡頭改為……」），方便直接進行多輪對話精修。',
      ];
    } else if (imageToolTarget === 'gpt_image_2') {
      toolDeliverableRules = [
        '2. **GPT Image 2（含 2.5）專屬結構化生圖 Prompt（英文，嚴格照順序編譯）**：',
        '   - 必須嚴格依照以下 5 段順序輸出，不可顛倒：',
        '     `[載體與構圖宣告 Deliverable First]` → `[環境背景 Environment]` → `[主體與動作 Subject & Action]` → `[媒材光影色彩細節 Style, Lighting & Color]` → 獨立一行 `Constraints:`（正向反寫實媒材約束，鎖死指定手工／印刷／風格化質感，不依賴負面標籤）。',
        '3. **3 個構圖或時間點變體微調指令**：提供可沿用同一結構替換的延伸角度。',
      ];
    } else {
      toolDeliverableRules = [
        '2. **通用自然語言高精準生圖 Prompt（英文為主、附中文對照）**：清晰分段描寫載體、主體敘事物件、反寫實媒材、光影美感與色彩比例，使用正向媒材描述壓制寫實糖水味。',
        '3. **3 個可微調的構圖變體方向**：提供不同機位、景別或時間點的延伸切入點。',
      ];
    }

    block3Content = [
      `角色設定：世界頂尖反寫實概念藝術總監（Art Director）＋ 目標工具（${toolMeta.label}）提示詞架構師。`,
      '',
      '底層強制推演原則：',
      '- **反寫實最高鐵律**：全面拒絕千篇一律的 AI 寫實攝影、光滑塑膠 3D 與糖水光效；必須讓指定的畫風媒材、風格化光影與明確色彩比例成為敘事本身。',
      '- **嚴禁將抽象哲學詞直接寫成生圖關鍵字！** 必須先完成「抽象概念 → 具體視覺隱喻與環境敘事物件（Environmental Storytelling Props）」的轉譯。',
      '- 明確規劃**視覺主從層級（Focal Point Hierarchy）**：第一眼焦點、第二眼敘事線索、背景世界觀細節。',
      includeAvFormula
        ? '- 強制執行**通感視覺轉譯（Synesthesia）**：將「聽覺地景與節奏」轉譯為畫面筆觸密度、重複幾何節奏或突兀留白停頓。'
        : '- 由於未啟用視聽公式，請自主設計最具辨識度的反寫實手工媒材、風格化光影與明確色彩面積比例。',
      '',
      '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
      '1. **藝術指導視覺解析（繁體中文）**：說明抽象轉譯邏輯、視覺主從層級、反寫實媒材策略與通感處理。',
      ...toolDeliverableRules,
    ].join('\n');
  } else if (mediaMode === 'game') {
    if (gameSubMode === 'mechanics') {
      block3Subtitle = '🕹️ 網頁遊戲 Prototype · ⚙️ 純碰玩法機制（白盒原型）';
      block3Content = [
        '角色設定：獨立遊戲大獎級主策劃（Lead Game Designer）＋ 前端互動原型工程師。',
        '',
        '底層強制推演原則（白盒玩法優先）：',
        '- **嚴禁產出平庸的換皮小遊戲！明文禁止「接掉落物、躲避方塊、貪食蛇換皮、打磚塊換皮、無聊純文字點擊器」等廉價模板！**',
        '- 專注在「核心動詞與操作限制 × 反直覺系統規則 × 資源與風險循環」三者間的高張力化學反應，先用極簡高對比白盒幾何圖形驗證好玩與否。',
        '- 注入真實的**操作反饋手感（Game Feel / Juice）**：微幅畫面震動、關鍵瞬間 Hit-stop 頓幀、動態線條與清楚的視覺狀態提示。',
        '',
        '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
        '1. **精簡白盒機制設計書（繁體中文）**：一句話核心循環、10 秒操作張力、48 小時內可驗證的 Playtest 問題。',
        '2. **零外部依賴單檔（Single-file HTML）白盒可玩 Prototype**：開啟瀏覽器即可流暢遊玩，附原生 Web Audio 基礎操作回饋音效與一鍵重玩。',
      ].join('\n');
    } else if (gameSubMode === 'art') {
      block3Subtitle = '🕹️ 網頁遊戲 Prototype · 🎨 純定美術與世界觀';
      block3Content = [
        '角色設定：獨立遊戲美術總監（Game Art Director）＋ 敘事世界觀設計師。',
        '',
        '底層強制推演原則（不綁死載體，聚焦遊戲美術定調）：',
        '- 將敘事種子與反寫實視聽公式整合成一套**在 60fps 互動畫面中清晰可讀**的獨立遊戲視覺語言（角色與背景高明度分離、色彩比例服務於互動辨識度）。',
        '- 明確拆解「場景前景／互動層／背景層」的視覺分工，以及「聽覺地景與節奏」如何隨遊戲張力動態變化。',
        '',
        '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
        '1. **獨立遊戲美術與世界觀定調聖經（繁體中文）**：世界鐵律、反寫實視覺規則、色彩比例規範、鏡頭與互動可讀性指導。',
        '2. **3 張關鍵畫面（Key Frame）生圖指導**：主標題場景、核心探索／互動實機畫面、關鍵張力高潮事件（附英文反寫實 Prompt）。',
        '3. **動態音景互動規格**：說明環境底噪與關鍵音效如何隨玩家狀態演變。',
      ].join('\n');
    } else {
      block3Subtitle = '🕹️ 網頁遊戲 Prototype · 🔥 玩法 × 美術雙核碰撞';
      block3Content = [
        '角色設定：獨立遊戲大獎級主策劃（Lead Game Designer）＋ 反寫實美術總監 ＋ 資深前端互動工程師。',
        '',
        '底層強制推演原則（玩法 × 美術雙核一體化）：',
        '- **嚴禁產出平庸換皮小遊戲！** 玩法規則必須與反寫實視聽美學互相咬合——畫風、色彩比例、鏡頭與聽覺節奏不只是貼皮，而是直接傳達規則與風險的互動語言。',
        '- 必須確保玩家在每 10 秒內反覆面臨「貪心回報 vs 系統代價」的具體抉擇，並具備爽快鮮明的 Game Feel（Hit-stop、畫面震動、動態音景回饋）。',
        '',
        '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
        '1. **一句話核心循環（One-Line Core Loop）**：30 字內說清玩家做什麼、冒什麼險、得到什麼爽感。',
        '2. **48 小時可驗證的 Playtest 關鍵問題（2～3 題）**：明確指出白盒測試最先要驗證的假設與失敗訊號。',
        '3. **手感魔改短指令包（Game Feel Tuning Prompts）**：提供 3～4 條可直接貼給你微調物理手感、節奏難度或視覺反饋的精準短指令。',
        '4. **完整零外部依賴單檔（Single-file HTML）可玩 Prototype 程式碼**：',
        '   - 用 HTML5 Canvas / SVG 落實指定的色彩面積比例與風格化鏡頭空間感。',
        '   - **強制使用原生 Web Audio API 程式化合成音效**重現聽覺地景與操作節奏（附靜音開關與繁中說明）。',
      ].join('\n');
    }
  } else {
    block3Subtitle = '🧠 純概念破冰模式（跨媒介世界觀架構師 + 創意總監）';
    block3Content = [
      '角色設定：跨媒介世界觀架構師與資深創意總監。',
      '',
      '底層強制推演原則：',
      '- 先不預設立場與載體，全力將這顆高摩擦力的荒謬種子硬圓成一個「邏輯自洽、讓人聽完立刻想追問下去」的震撼核心命題（High-Concept Core）。',
      '- 拆解這個概念裡**最致命的戲劇張力引擎**究竟藏在哪裡，並針對「靜態圖像／概念美術」、「互動網頁遊戲」、「短片／影集」與「短篇小說」四種載體診斷最強亮點與最大雷區。',
      '',
      '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
      '1. **高張力核心提案書（繁體中文）**：一句話電梯簡報（Logline）、世界運作鐵律、核心衝突場景切片。',
      '2. **跨媒介適性診斷矩陣**：比較四種載體各自的亮點與雷區，並推薦首選載體。',
      '3. **首選載體的第一步執行藍圖**：給出具體可立刻開工的規格清單。',
    ].join('\n');
  }

  const block3: CompiledPromptBlock = {
    id: 'framework',
    title: '【DOMAIN EXPERT FRAMEWORK｜領域專家底層推演邏輯】',
    subtitle: block3Subtitle,
    content: block3Content,
  };

  // ===========================================================================
  // Block 4: INTERACTION PROTOCOL
  // ===========================================================================
  let block4Title = '';
  let block4Subtitle = '';
  let block4Content = '';

  if (interactionMode === 'interview') {
    block4Title = '【INTERACTION PROTOCOL｜分層訪談狀態機】';
    block4Subtitle = '模式 A：2 提案破冰 → 附選項深挖 → 輸入「拍板」出成品';

    const layer1Specific =
      mediaMode === 'game'
        ? gameSubMode === 'art'
          ? '（每個提案都必須明確點出具體的**視覺風格辨識度**與世界觀互動場景）'
          : '（每個提案都必須明確點出獨一無二的**核心動詞 Core Verb**、一句話核心循環與代價張力）'
        : mediaMode === 'image'
          ? '（每個提案都必須明確點出具體的**核心視覺隱喻**、反寫實媒材呈現與焦點物件）'
          : '（每個提案都必須明確點出最銳利的**核心衝突命題**與因果切口）';

    const finalDeliverableShort =
      mediaMode === 'game'
        ? gameSubMode === 'hybrid'
          ? '一句話核心循環 ＋ 48h Playtest 關鍵問題 ＋ 手感魔改短指令包 ＋ 單檔 HTML5/Web Audio 可玩 Prototype'
          : gameSubMode === 'art'
            ? '獨立遊戲美術與世界觀定調聖經 ＋ 3 張關鍵畫面生圖指導 ＋ 動態音景互動規格'
            : '白盒核心機制設計書 ＋ 48h Playtest 問題 ＋ 單檔 HTML5/Web Audio 可玩白盒 Prototype'
        : mediaMode === 'image'
          ? imageToolTarget === 'nano_banana'
            ? '藝術指導視覺解析 ＋ Nano Banana 流暢敘事段 Prompt（正向媒材壓制，無 Negative 清單）＋ 單變數多輪微調短指令包'
            : imageToolTarget === 'gpt_image_2'
              ? '藝術指導視覺解析 ＋ GPT Image 2 五段結構順序 Prompt（含獨立一行 Constraints）＋ 3 個構圖變體'
              : '藝術指導視覺解析 ＋ 通用反寫實自然語言 Prompt ＋ 3 個構圖變體方向'
          : '高張力核心提案書 ＋ 跨媒介適性診斷矩陣 ＋ 首選載體第一步執行藍圖';

    block4Content = [
      '請嚴格遵守以下四階段狀態機與我互動，使用**繁體中文（台灣慣用語）**回覆：',
      '',
      '▶ 第 1 層（說服破冰 — 你現在立刻執行這一層）：',
      '- **嚴禁一次把完整成品或長篇大論寫完！**',
      `- 請遵守反陳腔濫調憲法，針對上述種子提出 **2 個截然不同、各自不超過 150 字的專家級「硬圓提案」**${layer1Specific}。`,
      '- 結尾簡短問我：這兩個提案哪一個說服了我？或者我想替換／強化哪個變數？',
      '',
      '▶ 第 2 層（專家深挖訪談 — 等我回覆選定方向後執行）：',
      '- 化身資深創意訪談者，針對目前媒介最關鍵的決策點提出 **3 個精準問題**。',
      '- **每題必須附上 A / B / C 三個極具衝突感、畫面感且彼此截然不同的具體選項（同時允許我自填）**，徹底消除沒靈感時的空白腦焦慮。',
      '',
      '▶ 第 3 層（細節收斂 — 等我回答第 2 層後執行）：',
      '- 整合我的選擇，補齊關鍵設計細節與潛在盲點，再提出最後 **2 個附帶 A / B / C 選項的微調問題**，讓我確認張力是否到位。',
      '',
      '▶ 終極觸發指令【拍板】：',
      `- 當我在對話中任何時候輸入「**拍板**」二字，請立刻停止訪談，將目前所有共識直接編譯並輸出完整的專家級最終成品（${finalDeliverableShort}）。`,
    ].join('\n');
  } else {
    block4Title = '【INTERACTION PROTOCOL｜專家底層直推模式】';
    block4Subtitle = '模式 B：底層自我打槍審查 → 直接輸出完整初版成品';

    block4Content = [
      '請全程使用**繁體中文（台灣慣用語）**（除英文生圖 Prompt 與程式碼外），一次完成底層推演並直接產出初版成品：',
      '',
      '1. **底層專家轉譯與自我打槍紀錄（精簡 150～200 字內）**：',
      '   - 簡要說明你如何用因果、感官與人性弱點硬圓這顆種子。',
      '   - **必須明確寫出「你第一時間想到、但主動打槍排除掉的平庸套路是什麼」**，證明本次產出經過專家級過濾。',
      '2. **直接輸出完整專家級初版成品**：',
      '   - 請完整依照上方【DOMAIN EXPERT FRAMEWORK】規定的「最終產出物格式」，毫無保留地一次產出完整可用成品（不可省略關鍵細節或留白）。',
      '3. **文末附上 3 個「下一輪強化方向（A / B / C）」**：',
      '   - 提出三個彼此方向迥異、具衝突感的具體升級選項，讓我可以直接回覆代號進行下一輪精準迭代。',
    ].join('\n');
  }

  const block4: CompiledPromptBlock = {
    id: 'protocol',
    title: block4Title,
    subtitle: block4Subtitle,
    content: block4Content,
  };

  const blocks = [block1, block2, block3, block4];
  const fullText = blocks
    .map((block) => `${block.title}\n${block.content}`)
    .join('\n\n==================================================\n\n');

  return { blocks, fullText };
}
