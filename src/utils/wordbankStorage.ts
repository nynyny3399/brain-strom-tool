import {
  ALL_SLOT_DEFINITIONS,
  CORE_ENGINES,
  GAME_MECHANICS_SLOTS,
  SLOT_DEFINITION_MAP,
  UNBLOCK_CONSTRAINT_SLOT,
  VISUAL_STYLE_POOLS,
} from '../data/engines';
import { DEFAULT_WORDBANK } from '../data/defaultWordbank';
import {
  SlotKey,
  WordbankData,
  WordbankEntry,
  WordbankEntryObject,
} from '../types/foundry';

export const STORAGE_KEY_V1 = 'seed_foundry_wordbank_v1';
export const STORAGE_KEY_V2 = 'seed_foundry_wordbank_v2';

const DEPRECATED_V1_KEYS = new Set<string>(['av_lighting', 'av_color']);
const VALID_SLOT_KEYS = new Set<string>(ALL_SLOT_DEFINITIONS.map((s) => s.key));

/**
 * 詞條向下相容工具函式
 */
export function normalizeEntry(entry: unknown): WordbankEntryObject | null {
  if (typeof entry === 'string') {
    const zh = entry.trim();
    return zh.length > 0 ? { zh } : null;
  }
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    const obj = entry as Record<string, unknown>;
    if (typeof obj.zh !== 'string') return null;
    const zh = obj.zh.trim();
    if (!zh) return null;
    const en = typeof obj.en === 'string' && obj.en.trim() ? obj.en.trim() : undefined;
    const note =
      typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined;
    const result: WordbankEntryObject = { zh };
    if (en) result.en = en;
    if (note) result.note = note;
    return result;
  }
  return null;
}

export function getEntryZh(entry: WordbankEntry): string {
  return typeof entry === 'string' ? entry : entry.zh;
}

export function getEntryEn(entry: WordbankEntry): string | undefined {
  return typeof entry === 'string' ? undefined : entry.en;
}

export function getEntryNote(entry: WordbankEntry): string | undefined {
  return typeof entry === 'string' ? undefined : entry.note;
}

export function compactEntry(obj: WordbankEntryObject): WordbankEntry {
  const zh = obj.zh.trim();
  const en = obj.en?.trim();
  const note = obj.note?.trim();
  if (!en && !note) return zh;
  const out: WordbankEntryObject = { zh };
  if (en) out.en = en;
  if (note) out.note = note;
  return out;
}

function cloneEntries(entries: WordbankEntry[]): WordbankEntry[] {
  return entries.map((e) => (typeof e === 'string' ? e : { ...e }));
}

export function cloneDefaultWordbank(): WordbankData {
  const copy = {} as WordbankData;
  for (const def of ALL_SLOT_DEFINITIONS) {
    copy[def.key] = cloneEntries(DEFAULT_WORDBANK[def.key]);
  }
  return copy;
}

function sanitizeSlotList(rawList: unknown): WordbankEntry[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const cleaned: WordbankEntry[] = [];
  for (const item of rawList) {
    const norm = normalizeEntry(item);
    if (!norm) continue;
    if (seen.has(norm.zh)) continue;
    seen.add(norm.zh);
    cleaned.push(compactEntry(norm));
  }
  return cleaned;
}

/**
 * 將使用者舊版 v1 保留槽位與 V2.1 預設詞庫安全合併：
 * - 優先保留 V2.1 預設詞庫（含 av_camera / av_audio 的 en 翻譯與新增 5 條風格化鏡頭）
 * - 自動附加使用者在 v1 自行新增的自訂詞條（依 zh 去重）
 * - 自動淘汰舊 av_lighting / av_color，絕不報錯或白屏
 */
export function migrateV1ToV2(v1Parsed: Record<string, unknown>): {
  wordbank: WordbankData;
  preservedCustomCount: number;
} {
  const migrated = cloneDefaultWordbank();
  let preservedCustomCount = 0;

  for (const def of ALL_SLOT_DEFINITIONS) {
    if (DEPRECATED_V1_KEYS.has(def.key)) continue;
    const rawCandidate = v1Parsed[def.key];
    if (!Array.isArray(rawCandidate)) continue;

    const v1Cleaned = sanitizeSlotList(rawCandidate);
    const existingZh = new Set(migrated[def.key].map((e) => getEntryZh(e)));

    for (const item of v1Cleaned) {
      const zh = getEntryZh(item);
      if (!existingZh.has(zh)) {
        existingZh.add(zh);
        migrated[def.key].push(item);
        preservedCustomCount += 1;
      }
    }
  }

  return { wordbank: migrated, preservedCustomCount };
}

export interface LoadWordbankResult {
  wordbank: WordbankData;
  migratedFromV1: boolean;
  preservedCustomCount: number;
}

export function loadWordbankWithMeta(): LoadWordbankResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {
        wordbank: cloneDefaultWordbank(),
        migratedFromV1: false,
        preservedCustomCount: 0,
      };
    }

    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const hydrated = cloneDefaultWordbank();
        for (const def of ALL_SLOT_DEFINITIONS) {
          const cleaned = sanitizeSlotList(parsed[def.key]);
          if (cleaned.length > 0) {
            hydrated[def.key] = cleaned;
          }
        }
        return {
          wordbank: hydrated,
          migratedFromV1: false,
          preservedCustomCount: 0,
        };
      }
    }

    // 嘗試從 v1 安全遷移至 v2
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Record<string, unknown>;
      if (parsedV1 && typeof parsedV1 === 'object' && !Array.isArray(parsedV1)) {
        const { wordbank, preservedCustomCount } = migrateV1ToV2(parsedV1);
        saveWordbank(wordbank);
        return {
          wordbank,
          migratedFromV1: true,
          preservedCustomCount,
        };
      }
    }

    const fresh = cloneDefaultWordbank();
    saveWordbank(fresh);
    return {
      wordbank: fresh,
      migratedFromV1: false,
      preservedCustomCount: 0,
    };
  } catch {
    return {
      wordbank: cloneDefaultWordbank(),
      migratedFromV1: false,
      preservedCustomCount: 0,
    };
  }
}

export function loadWordbank(): WordbankData {
  return loadWordbankWithMeta().wordbank;
}

export function saveWordbank(data: WordbankData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(data));
    }
  } catch {
    // 忽略儲存空間滿或無痕模式限制
  }
}

export function resetWordbankStorage(): WordbankData {
  const fresh = cloneDefaultWordbank();
  saveWordbank(fresh);
  return fresh;
}

export function countTotalEntries(data: WordbankData): number {
  return ALL_SLOT_DEFINITIONS.reduce(
    (sum, def) => sum + (data[def.key]?.length ?? 0),
    0
  );
}

export interface ImportValidationResult {
  ok: boolean;
  error?: string;
  mergedWordbank?: WordbankData;
  addedCount: number;
  duplicateCount: number;
  affectedSlots: SlotKey[];
  ignoredKeys: string[];
}

/**
 * 驗證並合併使用者貼入的 JSON 詞庫。
 * 同時向下相容舊版 `string[]` 與新版 `{ zh, en?, note? }[]`。
 */
export function validateAndMergeImportJson(
  rawJson: string,
  currentWordbank: WordbankData
): ImportValidationResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: '請先貼上要匯入的 JSON 內容。',
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  // 自動剝除常見 Markdown code fence
  const cleanedJson = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch (err) {
    const message = err instanceof Error ? err.message : '語法錯誤';
    return {
      ok: false,
      error: `JSON 格式解析失敗：${message}。請確認大括號、引號與逗號是否完整。`,
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error:
        '頂層結構必須是 JSON 物件（例如 { "av_style_2d": [{ "zh": "...", "en": "..." }] }）。',
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  const record = parsed as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length === 0) {
    return {
      ok: false,
      error: 'JSON 物件為空，沒有可匯入的欄位。',
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  const ignoredKeys: string[] = [];
  const validKeysFound: SlotKey[] = [];

  for (const key of keys) {
    if (!VALID_SLOT_KEYS.has(key)) {
      ignoredKeys.push(key);
      continue;
    }
    const val = record[key];
    if (!Array.isArray(val)) {
      return {
        ok: false,
        error: `欄位 "${key}" 的值必須是陣列（字串陣列或 { zh, en?, note? } 物件陣列）。`,
        addedCount: 0,
        duplicateCount: 0,
        affectedSlots: [],
        ignoredKeys,
      };
    }
    for (let i = 0; i < val.length; i += 1) {
      const norm = normalizeEntry(val[i]);
      if (!norm) {
        return {
          ok: false,
          error: `欄位 "${key}" 的第 ${i + 1} 筆資料格式無效（需為非空字串或包含非空 zh 的物件）。`,
          addedCount: 0,
          duplicateCount: 0,
          affectedSlots: [],
          ignoredKeys,
        };
      }
    }
    validKeysFound.push(key as SlotKey);
  }

  if (validKeysFound.length === 0) {
    return {
      ok: false,
      error: `找不到任何符合 V2.1 規格的槽位鍵名（被忽略的鍵名：${ignoredKeys.join('、')}）。建議使用「AI 補貨 Prompt」產出相容格式。`,
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys,
    };
  }

  const nextWordbank: WordbankData = {} as WordbankData;
  for (const def of ALL_SLOT_DEFINITIONS) {
    nextWordbank[def.key] = cloneEntries(currentWordbank[def.key]);
  }

  let addedCount = 0;
  let duplicateCount = 0;
  const affectedSlots: SlotKey[] = [];

  for (const slotKey of validKeysFound) {
    const incoming = sanitizeSlotList(record[slotKey]);
    const existingSet = new Set(nextWordbank[slotKey].map((e) => getEntryZh(e)));
    let addedInSlot = 0;

    for (const entry of incoming) {
      const zh = getEntryZh(entry);
      if (existingSet.has(zh)) {
        duplicateCount += 1;
      } else {
        existingSet.add(zh);
        nextWordbank[slotKey].push(entry);
        addedCount += 1;
        addedInSlot += 1;
      }
    }

    if (addedInSlot > 0) {
      affectedSlots.push(slotKey);
    }
  }

  return {
    ok: true,
    mergedWordbank: nextWordbank,
    addedCount,
    duplicateCount,
    affectedSlots,
    ignoredKeys,
  };
}

/**
 * 1. 常規專家詞條補貨 Prompt（支援 zh + en 雙語 JSON）
 */
export function buildRestockPrompt(target: 'all' | SlotKey): string {
  const schemaLines: string[] = [];

  if (target === 'all') {
    for (const engine of CORE_ENGINES) {
      schemaLines.push(`  // ${engine.name} (${engine.englishName})`);
      for (const slot of engine.slots) {
        schemaLines.push(`  "${slot.key}": [{ "zh": "${slot.label}（${slot.shortHint}）" }]`);
      }
    }
    schemaLines.push('  // 遊戲玩法機制 3 槽');
    for (const slot of GAME_MECHANICS_SLOTS) {
      schemaLines.push(`  "${slot.key}": [{ "zh": "${slot.label}（${slot.shortHint}）" }]`);
    }
    schemaLines.push('  // 異物與破局約束');
    schemaLines.push(`  "wildcard": [{ "zh": "強制異物／荒謬變數" }]`);
    schemaLines.push(
      `  "${UNBLOCK_CONSTRAINT_SLOT.key}": [{ "zh": "${UNBLOCK_CONSTRAINT_SLOT.label}" }]`
    );
    schemaLines.push('  // 反寫實視覺畫風 4 子池（務必附 en）');
    for (const pool of VISUAL_STYLE_POOLS) {
      schemaLines.push(
        `  "${pool.key}": [{ "zh": "${pool.label}", "en": "concise non-photorealistic English rendering cue" }]`
      );
    }
    schemaLines.push('  // 反寫實視聽、感覺與構圖（務必附 en）');
    schemaLines.push(
      `  "av_mood_atmosphere": [{ "zh": "感覺與意境氛圍", "en": "poetic emotional mood and atmosphere cue" }]`
    );
    schemaLines.push(
      `  "av_camera": [{ "zh": "鏡頭與空間關係", "en": "concise camera angle cue" }]`
    );
    schemaLines.push(
      `  "av_lighting_aesthetic": [{ "zh": "風格化光影美感設計", "en": "stylized lighting aesthetic cue" }]`
    );
    schemaLines.push(
      `  "av_color_ratio": [{ "zh": "色彩面積比例策略", "en": "explicit color ratio palette cue" }]`
    );
    schemaLines.push(
      `  "av_audio": [{ "zh": "聽覺地景與節奏", "en": "synesthetic rhythm/atmosphere cue" }]`
    );
    schemaLines.push(
      `  "av_target_canvas": [{ "zh": "用途載體 Deliverable", "en": "deliverable format cue" }]`
    );
    schemaLines.push(
      `  "av_comp_twist": [{ "zh": "進階構圖巧思", "en": "advanced composition twist cue" }]`
    );
  } else {
    const def = SLOT_DEFINITION_MAP[target];
    if (def.suggestEnglish) {
      schemaLines.push(
        `  "${def.key}": [{ "zh": "${def.label}（${def.shortHint}）", "en": "concise non-photorealistic English visual cue" }]`
      );
    } else {
      schemaLines.push(
        `  "${def.key}": [{ "zh": "${def.label}（${def.shortHint}）" }]`
      );
    }
  }

  const quantityDirective =
    target === 'all'
      ? '請從下方槽位中挑選 6～10 個你最有靈感的槽位，共計產出 **30 個全新專家級詞條**（每個指定槽位 3～5 條）。'
      : `請專注針對欄位 \`"${target}"\`（${SLOT_DEFINITION_MAP[target].label}），一次產出 **20 個全新、彼此風格與場景完全不重複的專家級詞條**。`;

  return `你現在是「種子鑄造廠｜Seed Foundry V2.1」的資深創意總監與詞庫建築師。
請依照以下嚴格規範，為我的拉霸靈感工具補充全新的高密度創意詞條，並**只輸出純 JSON 程式碼區塊**（不要有任何多餘開場白或結尾說明），讓我可以直接貼回工具匯入合併。

【補貨數量與目標】
${quantityDirective}

【語言與品質鐵律（最高優先）】
1. 中文欄位 \`zh\` 一律使用**繁體中文（台灣慣用語）**。
2. 所有視聽／畫風／光影／色彩／構圖／載體槽位（\`av_*\`）**必須附上精準簡短的英文 \`en\` 欄位**（10～24 字內，反寫實、可直接用於 Nano Banana / GPT Image 2 生圖組裝）。
3. ❌ **嚴禁 AI 寫實糖水與偷懶標籤**：禁止「photorealistic, 8k, octane render, unreal engine, 魔法、孤獨、賽博龐克、量子力學、夢境、資本主義異化」等空泛詞彙，也**嚴禁在 zh / en 中提及任何藝術家或作品名稱**。
4. ✅ **必須具備高度具體感、媒材肌理、物理細節、明確色彩比例或荒謬摩擦力**。

【相容 V2.1 JSON Schema（鍵名必須完全一致，不可自行創造新鍵名）】
{
${schemaLines.join(',\n')}
}

請直接輸出合法且可直接 \`JSON.parse()\` 解析的純 JSON 物件：`;
}

/**
 * 2. 🎨 截圖／作品拆解成無名氏詞條 Prompt
 * 去作品名化拆解，並將原作品參考填進私密 note 欄位（絕不編譯進 Prompt 輸出）
 */
export function buildReferenceDeconstructPrompt(target: 'all' | SlotKey): string {
  const focusHint =
    target === 'all'
      ? '請同時拆解成以下適用的 V2.1 視聽槽位（`av_style_2d` / `av_style_print` / `av_style_3d` / `av_style_craft` 擇一最吻合者 + `av_lighting_aesthetic` + `av_color_ratio` + `av_camera` + `av_comp_twist` + `av_target_canvas`）。'
      : `請專注將該截圖／參考作品的視覺語言拆解為欄位 \`"${target}"\`（${SLOT_DEFINITION_MAP[target].label}）的 3～5 條可複用詞條。`;

  return `你現在是「種子鑄造廠｜Seed Foundry V2.1」的資深藝術總監與視覺逆向工程師。
我會在下方附上**一張截圖／插畫／遊戲畫面，或一部作品名稱與視覺參考**。請你將它的視覺美感**徹底「去作品名化、去人名化」**，拆解成可直接匯入本工具的反寫實無名氏詞條 JSON。

【拆解目標】
${focusHint}

【最高鐵律：無名氏純技法拆解 + 私密備忘分離】
1. **\`zh\` 與 \`en\` 欄位中，嚴禁出現任何作品名稱、遊戲名、導演名、畫師名、IP 或品牌名稱！**
   - 必須將風格還原為「底層物理媒材、筆觸／印刷／模型工藝、光影動機與色階、明確色彩面積百分比、鏡頭透視與構圖結構」。
2. **\`en\` 欄位必填**：提供精準簡短（10～24 字）的反寫實英文視覺描述，禁用 photorealistic / 8k / trending on artstation。
3. **\`note\` 欄位（私密出處備忘）**：把這組視覺原本參考自哪部作品、哪個場景或創作者記憶點填進 \`note\` 欄位（例如 \`"參考：《某某作品》第三章雨夜場景配色"\`）。工具只會在 UI 顯示小字防失憶，**絕對不會編譯進任何生圖或 AI Prompt 輸出**。

【輸出格式：僅輸出合法純 JSON（不可有多餘前言或結語）】
{
  "av_style_2d": [
    {
      "zh": "（去作品名化的台灣繁中媒材與畫風描述）",
      "en": "concise anonymized non-photorealistic English style description",
      "note": "參考出處備忘（僅供私密紀錄）"
    }
  ],
  "av_lighting_aesthetic": [
    {
      "zh": "（去作品名化的光影美感設計）",
      "en": "concise stylized lighting aesthetic description",
      "note": "參考出處備忘"
    }
  ],
  "av_color_ratio": [
    {
      "zh": "（明確百分比的色彩面積比例策略，如 75% / 20% / 5%）",
      "en": "75% ..., 20% ..., 5% ...",
      "note": "參考出處備忘"
    }
  ]
}

（請等待我貼上截圖或作品名稱後，直接開始拆解並輸出上述純 JSON。）`;
}
