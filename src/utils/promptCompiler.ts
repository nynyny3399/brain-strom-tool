import { AV_SLOTS, CORE_ENGINES, WILDCARD_SLOT } from '../data/engines';
import {
  AllSlotsState,
  CompiledPromptBlock,
  CompiledPromptResult,
  EngineId,
  InteractionMode,
  MediaMode,
} from '../types/foundry';

export interface CompilePromptInput {
  engineId: EngineId;
  slots: AllSlotsState;
  wildcardEnabled: boolean;
  avEnabled: boolean;
  mediaMode: MediaMode;
  interactionMode: InteractionMode;
}

export function compileProtocolPrompt(input: CompilePromptInput): CompiledPromptResult {
  const {
    engineId,
    slots,
    wildcardEnabled,
    avEnabled,
    mediaMode,
    interactionMode,
  } = input;

  const engine =
    CORE_ENGINES.find((e) => e.id === engineId) ?? CORE_ENGINES[0];

  // ===========================================================================
  // Block 1: SEED PAYLOAD
  // ===========================================================================
  const seedLines: string[] = [
    `核心概念引擎：${engine.name} (${engine.englishName})`,
    ...engine.slots.map((slot) => {
      const val = slots[slot.key].value.trim() || '（未填寫）';
      return `- [${slot.label}]：${val}`;
    }),
  ];

  if (wildcardEnabled) {
    const wcVal = slots[WILDCARD_SLOT.key].value.trim() || '（未填寫）';
    seedLines.push('');
    seedLines.push('Wildcard 強制異物破壞槽：');
    seedLines.push(`- [${WILDCARD_SLOT.label}]：${wcVal}`);
  }

  if (avEnabled) {
    seedLines.push('');
    seedLines.push('專家級視聽公式參數：');
    for (const slot of AV_SLOTS) {
      const val = slots[slot.key].value.trim() || '（未填寫）';
      if (slot.key === 'av_audio' && mediaMode === 'image') {
        seedLines.push(
          `- [${slot.label}]：${val}\n  ↳ 【✨ 通感轉譯指令 (Synesthesia)】：目前為靜態圖像模式，請勿忽略此聽覺參數，務必將其透過通感轉譯為畫面的筆觸密度、線條張力、視覺噪訊、空間留白節奏與構圖壓迫感。`
        );
      } else {
        seedLines.push(`- [${slot.label}]：${val}`);
      }
    }
  }

  const block1: CompiledPromptBlock = {
    id: 'seed',
    title: '【SEED PAYLOAD｜原始概念種子】',
    subtitle: `${engine.name}${wildcardEnabled ? ' + Wildcard' : ''}${avEnabled ? ' + 視聽公式' : ''}`,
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
    '1. 嚴密的內部因果鏈與真實的社會／經濟／物理代價（例如誰靠這件事套利、哪個公家機關負責蓋章、資源如何重新分配）。',
    '2. 極具衝擊力的具體感官細節（溫度、氣味、材質磨損、身體生理反應與環境痕跡）。',
    '3. 真實、自私、矛盾或脆弱的人性弱點（人在走投無路時的算計、體面與妥協）。',
  ].join('\n');

  const block2: CompiledPromptBlock = {
    id: 'constitution',
    title: '【ANTI-CLICHÉ CONSTITUTION｜防偷懶說服憲法】',
    subtitle: '禁止夢境/量子藉口 · 強制因果與人性硬圓',
    content: block2Content,
  };

  // ===========================================================================
  // Block 3: DOMAIN EXPERT FRAMEWORK
  // ===========================================================================
  let block3Subtitle = '';
  let block3Content = '';

  if (mediaMode === 'image') {
    block3Subtitle = '🎨 圖像專家模式（概念藝術總監 + DOP）';
    block3Content = [
      '角色設定：世界頂尖概念藝術總監（Art Director）與電影攝影指導（Director of Photography）。',
      '',
      '底層強制推演原則：',
      '- **嚴禁將抽象哲學詞或抽象設定直接寫成生圖關鍵字！** 你必須先在底層完成「抽象概念 → 具體視覺隱喻與環境敘事物件（Environmental Storytelling Props）」的轉譯，讓觀者光看畫面裡的物件痕跡就能讀懂背後故事。',
      '- 明確規劃**視覺主從層級（Focal Point Hierarchy）**：第一眼焦點、第二眼敘事線索、背景世界觀細節。',
      '- 確立**物理光源動機（Lighting Motivation）**：每道光必須有真實的物理來源與方向，嚴禁無來由的戲劇假光。',
      '- 精準落實**光學鏡頭焦段與視角畸變**、**表面物理媒材與顆粒質感**、以及**明確的色彩面積比例張力**。',
      avEnabled
        ? '- 強制執行**通感視覺轉譯（Synesthesia Translation）**：將種子中的「聽覺地景與節奏」轉譯為視覺頻率（例如重複幾何節奏、高頻顆粒噪訊、突兀留白停頓、筆觸或動態模糊張力）。'
        : '- 由於未啟用視聽參數槽，請你以電影攝影指導的專業，自主為此概念設計最具壓迫感或反差感的鏡頭、光影與色彩比例。',
      '',
      '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
      '1. **藝術指導視覺解析（繁體中文）**：說明抽象轉譯邏輯、視覺主從層級、光源動機與通感處理。',
      '2. **專家級英文結構化生圖 Prompt**：可直接複製給 Midjourney / Flux / Imagen 使用的高精準英文 Prompt（涵蓋主體動作、敘事物件、光學鏡頭、物理光源、材質顆粒、色彩比例與構圖）。',
      '3. **專屬負面排除詞（Negative Prompt）**：針對本主題量身排除容易毀掉質感的 AI 俗套元素。',
      '4. **3 個可微調的構圖變體方向**：提供不同機位、景別或時間點的延伸切入點。',
    ].join('\n');
  } else if (mediaMode === 'game') {
    block3Subtitle = '🕹️ 網頁遊戲 Prototype 專家模式（獨立遊戲主策劃 + 前端互動工程師）';
    block3Content = [
      '角色設定：獨立遊戲大獎級主策劃（Lead Game Designer）＋ 資深前端互動工程師。',
      '',
      '底層強制推演原則：',
      '- **嚴禁產出平庸的換皮小遊戲！明文禁止「接掉落物、躲避方塊、貪食蛇換皮、打磚塊換皮、無聊純文字按鈕點擊器（Idle Clicker）」等廉價模板！**',
      '- 必須從種子的荒謬規則與代價結構中，反向推導出**獨一無二的核心動詞（Core Verb，玩家在每 10 秒內不斷重複、且直接呼應主題張力的關鍵操作）**。',
      '- 設計清晰的**風險與回報張力循環（Risk-Reward Loop）**：讓玩家每一次貪心或猶豫都必須即時承受種子的核心代價。',
      '- 注入真實的**操作反饋手感（Game Feel / Juice）**：例如微幅畫面震動、關鍵瞬間的時間停頓（Hit-stop）、視覺畸變、張力漸強的動態 UI 回饋。',
      '- **底層自我審查**：如果你的第一個點子流於俗套或只是把主題貼皮在現成遊戲上，請在思考過程中直接自我打槍重來，直到機制本身就能講故事。',
      '',
      '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
      '1. **精簡核心機制設計書（繁體中文）**：清楚列出核心動詞、10 秒操作循環、風險回報與勝負／代價條件。',
      '2. **完整、零外部依賴、單一檔案（Single-file HTML，內含完整 CSS 與 JS）可玩 Prototype 程式碼**：',
      '   - 存成 `.html` 直接用瀏覽器打開即可流暢遊玩，不依賴任何外部 CDN、圖片或音檔。',
      '   - 使用 HTML5 Canvas 或動態 SVG 精準呈現種子的空間構圖與色彩張力策略。',
      '   - **強制使用原生 Web Audio API 程式化合成音效**，重現種子中「聽覺地景與節奏」的底噪、張力或反常停頓（附靜音開關）。',
      '   - 內建清楚的繁體中文操作說明、即時狀態反饋與一鍵重玩按鈕。',
    ].join('\n');
  } else {
    block3Subtitle = '🧠 純概念破冰模式（跨媒介世界觀架構師 + 創意總監）';
    block3Content = [
      '角色設定：跨媒介世界觀架構師與資深創意總監。',
      '',
      '底層強制推演原則：',
      '- 先不預設立場與載體，全力將這顆高摩擦力的荒謬種子硬圓成一個「邏輯自洽、讓人聽完立刻想追問下去」的震撼核心命題（High-Concept Core）。',
      '- 拆解這個概念裡**最致命的戲劇張力引擎**究竟藏在哪裡：是視覺奇觀、互動規則的道德煎熬、台詞交鋒的心理博弈，還是長線世界觀的制度崩壞？',
      '- 針對「靜態圖像／概念美術」、「互動網頁遊戲」、「短片／影集」與「短篇小說」四種載體，診斷各自最值得發揮的切入點，並給出你最推薦的首選媒介與具體理由。',
      '',
      '最終「拍板」產出物格式（未拍板前請遵守下方互動協議，切勿搶跑）：',
      '1. **高張力核心提案書（繁體中文）**：一句話電梯簡報（Logline）、世界運作鐵律、核心衝突場景切片。',
      '2. **跨媒介適性診斷矩陣**：比較圖像、遊戲、短片、小說四種展開方向各自的「最強亮點」與「最大雷區」。',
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
        ? '（每個提案都必須明確點出獨一無二的**核心動詞 Core Verb** 與代價循環）'
        : mediaMode === 'image'
          ? '（每個提案都必須明確點出具體的**核心視覺隱喻**與畫面焦點物件）'
          : '（每個提案都必須明確點出最銳利的**核心衝突命題**與因果切口）';

    const finalDeliverableShort =
      mediaMode === 'game'
        ? '精簡核心機制設計書 ＋ 完整零依賴單檔 HTML5/CSS/JS（含 Web Audio 合成音效）可玩 Prototype 程式碼'
        : mediaMode === 'image'
          ? '藝術指導視覺解析 ＋ 專家級英文結構化生圖 Prompt ＋ 專屬 Negative Prompt ＋ 3 個構圖變體方向'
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
