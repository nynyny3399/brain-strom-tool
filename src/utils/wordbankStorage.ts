import { ALL_SLOT_DEFINITIONS, CORE_ENGINES, SLOT_DEFINITION_MAP } from '../data/engines';
import { DEFAULT_WORDBANK } from '../data/defaultWordbank';
import { SlotKey, WordbankData } from '../types/foundry';

const STORAGE_KEY = 'seed_foundry_wordbank_v1';

const VALID_SLOT_KEYS = new Set<string>(ALL_SLOT_DEFINITIONS.map((s) => s.key));

export function cloneDefaultWordbank(): WordbankData {
  const copy = {} as WordbankData;
  for (const def of ALL_SLOT_DEFINITIONS) {
    copy[def.key] = [...DEFAULT_WORDBANK[def.key]];
  }
  return copy;
}

export function loadWordbank(): WordbankData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneDefaultWordbank();
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return cloneDefaultWordbank();
    }

    const hydrated = cloneDefaultWordbank();
    for (const def of ALL_SLOT_DEFINITIONS) {
      const candidate = parsed[def.key];
      if (Array.isArray(candidate)) {
        const cleaned = candidate
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        if (cleaned.length > 0) {
          hydrated[def.key] = Array.from(new Set(cleaned));
        }
      }
    }
    return hydrated;
  } catch {
    return cloneDefaultWordbank();
  }
}

export function saveWordbank(data: WordbankData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully in restricted environments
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

export interface MergeImportResult {
  ok: boolean;
  error?: string;
  mergedWordbank?: WordbankData;
  addedCount: number;
  duplicateCount: number;
  affectedSlots: SlotKey[];
  ignoredKeys: string[];
}

/**
 * Validates and merges a JSON string (partial or full wordbank) into the current wordbank.
 * Never overwrites existing entries; appends deduplicated new entries.
 */
export function validateAndMergeWordbankJson(
  jsonText: string,
  currentWordbank: WordbankData
): MergeImportResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: '請先貼上 JSON 內容再進行匯入。',
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  // Strip optional markdown code fences if the user pasted directly from ChatGPT/Gemini
  const unwrapped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(unwrapped);
  } catch (err) {
    return {
      ok: false,
      error: `JSON 格式解析失敗，請確認引號、逗號與大括號是否完整（${
        err instanceof Error ? err.message : '語法錯誤'
      }）。`,
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: '頂層結構必須是 JSON 物件（例如 { "wildcard": ["詞條一", "詞條二"] }），不可為陣列或純文字。',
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
      error: 'JSON 物件內沒有任何欄位。',
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys: [],
    };
  }

  const validKeysFound: SlotKey[] = [];
  const ignoredKeys: string[] = [];

  for (const key of keys) {
    if (VALID_SLOT_KEYS.has(key)) {
      const value = record[key];
      if (!Array.isArray(value)) {
        return {
          ok: false,
          error: `欄位 "${key}" 的值必須是字串陣列（例如 ["詞條A", "詞條B"]）。`,
          addedCount: 0,
          duplicateCount: 0,
          affectedSlots: [],
          ignoredKeys: [],
        };
      }
      const hasNonString = value.some((item) => typeof item !== 'string');
      if (hasNonString) {
        return {
          ok: false,
          error: `欄位 "${key}" 陣列中包含非文字項目，請確認所有詞條皆為純文字字串。`,
          addedCount: 0,
          duplicateCount: 0,
          affectedSlots: [],
          ignoredKeys: [],
        };
      }
      validKeysFound.push(key as SlotKey);
    } else {
      ignoredKeys.push(key);
    }
  }

  if (validKeysFound.length === 0) {
    return {
      ok: false,
      error: `找不到任何符合系統規格的槽位鍵名（辨識到的無效鍵名：${ignoredKeys.join('、')}）。建議使用「複製 AI 詞庫補貨 Prompt」產出相容格式。`,
      addedCount: 0,
      duplicateCount: 0,
      affectedSlots: [],
      ignoredKeys,
    };
  }

  const nextWordbank: WordbankData = {} as WordbankData;
  for (const def of ALL_SLOT_DEFINITIONS) {
    nextWordbank[def.key] = [...currentWordbank[def.key]];
  }

  let addedCount = 0;
  let duplicateCount = 0;
  const affectedSlots: SlotKey[] = [];

  for (const slotKey of validKeysFound) {
    const incoming = (record[slotKey] as string[])
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const existingSet = new Set(nextWordbank[slotKey]);
    let addedInSlot = 0;

    for (const entry of incoming) {
      if (existingSet.has(entry)) {
        duplicateCount += 1;
      } else {
        existingSet.add(entry);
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
 * Generates the standardized "AI Wordbank Restock Prompt" that creators can paste
 * into any free external LLM (Gemini / ChatGPT / Claude) to generate 30 high-density entries.
 */
export function buildRestockPrompt(target: 'all' | SlotKey): string {
  const schemaLines: string[] = [];

  if (target === 'all') {
    for (const engine of CORE_ENGINES) {
      schemaLines.push(`// ${engine.name} (${engine.englishName})`);
      for (const slot of engine.slots) {
        schemaLines.push(`  "${slot.key}": ["${slot.label}（${slot.shortHint}）"]`);
      }
    }
    schemaLines.push('// Wildcard 破壞槽');
    schemaLines.push(
      `  "wildcard": ["強制異物／荒謬變數（八竿子打不著的具體物件、人物或異常事件）"]`
    );
    schemaLines.push('// 專家視聽公式');
    schemaLines.push(`  "av_camera": ["鏡頭與空間關係（構圖壓迫感、鏡頭畸變、窺視角度）"]`);
    schemaLines.push(`  "av_lighting": ["光影與媒材質感（物理光源動機、顆粒、潮濕表面肌理）"]`);
    schemaLines.push(`  "av_color": ["色彩張力策略（明確主副色百分比與對比關係）"]`);
    schemaLines.push(`  "av_audio": ["聽覺地景與節奏（環境底噪、物理摩擦細節、反常節拍或靜音）"]`);
  } else {
    const def = SLOT_DEFINITION_MAP[target];
    schemaLines.push(`  "${def.key}": ["${def.label}（${def.shortHint}）"]`);
  }

  const quantityDirective =
    target === 'all'
      ? '請從下方 20 個槽位中挑選 6～10 個你最有靈感的槽位，共計產出 **30 個全新專家級詞條**（或每個指定槽位 3～5 條，總計 30 條）。'
      : `請專注針對欄位 \`"${target}"\`（${SLOT_DEFINITION_MAP[target].label}），一次產出 **30 個全新、彼此風格與場景完全不重複的專家級詞條**。`;

  return `你現在是「種子鑄造廠｜Seed Foundry」的資深創意總監與詞庫建築師。
請依照以下嚴格規範，為我的拉霸靈感工具補充全新的高密度創意詞條，並**只輸出純 JSON 程式碼區塊**（不要有任何多餘開場白或結尾說明），讓我可以直接複製貼回工具匯入合併。

【補貨數量與目標】
${quantityDirective}

【語言與品質鐵律（最高優先）】
1. 語言一律使用**繁體中文（台灣慣用語）**。
2. ❌ **嚴禁偷懶籠統詞與廉價陳腔濫調**：絕對禁止出現「魔法、孤獨、森林、未來、賽博龐克、機器人、憂鬱、神秘、黑暗、奇幻、平行宇宙、量子力學、夢境、資本主義異化」等空泛標籤。
3. ✅ **必須具備高度具體感、畫面感、物理細節或荒謬摩擦力**：每個詞條長度控制在 18～45 字，必須包含具體物件、日常制度、身體感官、比例數字或意想不到的衝突細節。
4. 品質參考標竿：
   - 法則類好範例：「只要對視超過三秒就會交換彼此最近一次撒的謊」、「所有金屬在夜晚會軟化並長出類似植物的根鬚」
   - 異物類好範例：「一罐過期七年但還在發出微弱廣播聲的沙丁魚罐頭」、「堅持要開立發票的婚禮司儀」
   - 鏡頭類好範例：「極端魚眼貼臉特寫，背景空間嚴重扭曲變形」、「低於腳踝的蟲眼仰視，主體如巨塔般具有壓迫感」
   - 色彩類好範例：「90% 潮濕死寂的水泥灰，僅在視覺焦點保留 10% 刺眼警示橘」
   - 聽覺類好範例：「老舊日光燈即將燒毀的高頻電流嗡鳴，每隔七秒突然陷入一秒絕對死寂」

【相容 JSON Schema（鍵名必須完全一致，不可自行創造新鍵名）】
{
${schemaLines.join(',\n')}
}

請直接輸出合法且可直接 \`JSON.parse()\` 解析的純 JSON 物件：`;
}
