import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ALL_SLOT_DEFINITIONS, CORE_ENGINES } from '../data/engines';
import { SlotKey, WordbankData } from '../types/foundry';
import {
  buildRestockPrompt,
  countTotalEntries,
  validateAndMergeWordbankJson,
} from '../utils/wordbankStorage';

interface WordbankModalProps {
  isOpen: boolean;
  wordbank: WordbankData;
  onClose: () => void;
  onUpdateWordbank: (next: WordbankData) => void;
  onResetWordbank: () => void;
}

type ModalTab = 'restock' | 'import' | 'browse' | 'export';

async function copyString(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function getSlotGroupLabel(slotKey: SlotKey): string {
  for (const engine of CORE_ENGINES) {
    const match = engine.slots.find((s) => s.key === slotKey);
    if (match) return `${engine.name} · ${match.label}`;
  }
  if (slotKey === 'wildcard') return 'Wildcard · 強制異物／荒謬變數';
  const avMatch = ALL_SLOT_DEFINITIONS.find((s) => s.key === slotKey);
  return avMatch ? `視聽公式 · ${avMatch.label}` : slotKey;
}

export const WordbankModal: React.FC<WordbankModalProps> = ({
  isOpen,
  wordbank,
  onClose,
  onUpdateWordbank,
  onResetWordbank,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('restock');

  // Restock tab state
  const [restockTarget, setRestockTarget] = useState<'all' | SlotKey>('all');
  const [copiedRestock, setCopiedRestock] = useState(false);

  // Import tab state
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Browse tab state
  const [selectedSlot, setSelectedSlot] = useState<SlotKey>('whatif_law');
  const [newEntryText, setNewEntryText] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);

  // Export & Reset tab state
  const [copiedExport, setCopiedExport] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetDoneNotice, setResetDoneNotice] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const totalCount = useMemo(() => countTotalEntries(wordbank), [wordbank]);
  const restockPrompt = useMemo(
    () => buildRestockPrompt(restockTarget),
    [restockTarget]
  );
  const exportedJson = useMemo(
    () => JSON.stringify(wordbank, null, 2),
    [wordbank]
  );

  if (!isOpen) return null;

  const handleCopyRestock = async () => {
    const ok = await copyString(restockPrompt);
    if (ok) {
      setCopiedRestock(true);
      window.setTimeout(() => setCopiedRestock(false), 2200);
    }
  };

  const handleMergeImport = () => {
    const result = validateAndMergeWordbankJson(importText, wordbank);
    if (!result.ok || !result.mergedWordbank) {
      setImportFeedback({
        type: 'error',
        message: result.error ?? '匯入失敗，請檢查 JSON 格式。',
      });
      return;
    }

    onUpdateWordbank(result.mergedWordbank);
    const ignoredNote =
      result.ignoredKeys.length > 0
        ? `（已略過未辨識鍵名：${result.ignoredKeys.join('、')}）`
        : '';

    if (result.addedCount === 0) {
      setImportFeedback({
        type: 'success',
        message: `格式驗證通過，但輸入的 ${result.duplicateCount} 條詞彙都已存在詞庫中，未重複新增。${ignoredNote}`,
      });
    } else {
      setImportFeedback({
        type: 'success',
        message: `成功合併新增 ${result.addedCount} 條專家詞條至 ${result.affectedSlots.length} 個槽位${
          result.duplicateCount > 0 ? `（略過 ${result.duplicateCount} 條重複項）` : ''
        }，已自動儲存至瀏覽器 localStorage。${ignoredNote}`,
      });
      setImportText('');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
        setImportFeedback(null);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleAddSingleEntry = () => {
    const trimmed = newEntryText.trim();
    if (!trimmed) {
      setEntryError('請輸入具體詞條內容。');
      return;
    }
    const currentList = wordbank[selectedSlot];
    if (currentList.includes(trimmed)) {
      setEntryError('此槽位已存在完全相同的詞條。');
      return;
    }
    const next: WordbankData = {
      ...wordbank,
      [selectedSlot]: [trimmed, ...currentList],
    };
    onUpdateWordbank(next);
    setNewEntryText('');
    setEntryError(null);
  };

  const handleDeleteEntry = (slotKey: SlotKey, entry: string) => {
    const currentList = wordbank[slotKey];
    if (currentList.length <= 1) return;
    const next: WordbankData = {
      ...wordbank,
      [slotKey]: currentList.filter((item) => item !== entry),
    };
    onUpdateWordbank(next);
  };

  const handleCopyExport = async () => {
    const ok = await copyString(exportedJson);
    if (ok) {
      setCopiedExport(true);
      window.setTimeout(() => setCopiedExport(false), 2200);
    }
  };

  const handleDownloadExport = () => {
    const blob = new Blob([exportedJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seed-foundry-wordbank-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    onResetWordbank();
    setConfirmingReset(false);
    setResetDoneNotice(true);
    window.setTimeout(() => setResetDoneNotice(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wordbank-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4">
          <div>
            <h2
              id="wordbank-modal-title"
              className="text-lg font-bold tracking-tight text-zinc-900"
            >
              詞庫管理與零成本補貨系統
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
              目前共收錄 {totalCount.toLocaleString()} 條專家級詞彙 · 涵蓋 20 個獨立槽位 · 自動儲存於本機 localStorage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉詞庫管理視窗"
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 bg-zinc-50/80 px-6 py-2.5">
          {(
            [
              { id: 'restock', label: 'AI 詞庫補貨 Prompt' },
              { id: 'import', label: '匯入／合併 JSON' },
              { id: 'browse', label: '檢視與手動增刪' },
              { id: 'export', label: '匯出與恢復預設' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setConfirmingReset(false);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="foundry-scroll flex-1 overflow-y-auto px-6 py-5">
          {/* TAB 1: AI RESTOCK PROMPT */}
          {activeTab === 'restock' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs leading-relaxed text-zinc-600">
                <p className="font-semibold text-zinc-900">
                  零成本無限補貨三步驟（無需任何 API Key）
                </p>
                <p className="mt-1">
                  1. 選擇補貨範圍並複製下方標準化提示詞 → 2. 貼到任意外部免費 AI（Gemini / ChatGPT / Claude）產生 30 個全新專家詞條 JSON → 3. 切換到「匯入／合併 JSON」分頁貼上，系統會自動去重並即時併入拉霸池。
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="restock-target-select"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    指定本次補貨目標槽位
                  </label>
                  <select
                    id="restock-target-select"
                    value={restockTarget}
                    onChange={(e) =>
                      setRestockTarget(e.target.value as 'all' | SlotKey)
                    }
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                  >
                    <option value="all">全部槽位綜合補貨（共產出 30 條）</option>
                    {ALL_SLOT_DEFINITIONS.map((slot) => (
                      <option key={slot.key} value={slot.key}>
                        專攻單槽：{getSlotGroupLabel(slot.key)}（目前 {wordbank[slot.key].length} 條）
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleCopyRestock}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    copiedRestock
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  }`}
                >
                  {copiedRestock ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>已複製補貨 Prompt</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>一鍵複製補貨 Prompt</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-zinc-500">
                  補貨 Prompt 預覽（已內建防陳腔濫調憲法與完全相容 JSON Schema）
                </div>
                <pre className="foundry-scroll max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700">
                  {restockPrompt}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT / MERGE JSON */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs leading-relaxed text-zinc-600">
                  貼上外部 AI 生成的 JSON 物件（支援只包含部分槽位，也自動容錯 <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-zinc-800">```json</code> 標記）。系統會<strong>合併追加</strong>並過濾重複項，絕不覆蓋你原本的詞庫。
                </p>
                <div className="shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>從 .json 檔案載入</span>
                  </button>
                </div>
              </div>

              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importFeedback) setImportFeedback(null);
                }}
                rows={10}
                placeholder={`{\n  "wildcard": [\n    "一台只要輸入生日就會印出你上次說謊時間的便利商店影印機"\n  ],\n  "av_camera": [\n    "從超商冷凍櫃玻璃門內部往外窺視的微霧廣角鏡頭"\n  ]\n}`}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />

              {importFeedback && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                    importFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {importFeedback.type === 'success' ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <span>{importFeedback.message}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                {importText.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setImportText('');
                      setImportFeedback(null);
                    }}
                    className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                  >
                    清空輸入框
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleMergeImport}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 transition-colors"
                >
                  <Upload className="h-4 w-4" />
                  <span>驗證並合併匯入詞庫</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: BROWSE & QUICK ADD/DELETE */}
          {activeTab === 'browse' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="browse-slot-select"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  選擇要檢視或編輯的槽位
                </label>
                <select
                  id="browse-slot-select"
                  value={selectedSlot}
                  onChange={(e) => {
                    setSelectedSlot(e.target.value as SlotKey);
                    setEntryError(null);
                  }}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                >
                  {ALL_SLOT_DEFINITIONS.map((slot) => (
                    <option key={slot.key} value={slot.key}>
                      {getSlotGroupLabel(slot.key)}（{wordbank[slot.key].length} 條）
                    </option>
                  ))}
                </select>
              </div>

              {/* Add new single entry */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newEntryText}
                  onChange={(e) => {
                    setNewEntryText(e.target.value);
                    if (entryError) setEntryError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSingleEntry();
                    }
                  }}
                  placeholder="輸入一條新的具體高密度詞條，按 Enter 或右側按鈕新增..."
                  className="flex-1 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
                <button
                  type="button"
                  onClick={handleAddSingleEntry}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>新增詞條</span>
                </button>
              </div>
              {entryError && (
                <p className="text-xs text-red-600">{entryError}</p>
              )}

              {/* Entries List */}
              <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-zinc-50/40">
                {wordbank[selectedSlot].map((item, idx) => (
                  <div
                    key={`${selectedSlot}-${idx}-${item.slice(0, 12)}`}
                    className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-white transition-colors"
                  >
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[11px] font-mono text-zinc-400 tabular-nums shrink-0 w-5 text-right">
                        {idx + 1}.
                      </span>
                      <span className="text-sm leading-relaxed text-zinc-800 break-words">
                        {item}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={wordbank[selectedSlot].length <= 1}
                      onClick={() => handleDeleteEntry(selectedSlot, item)}
                      title={
                        wordbank[selectedSlot].length <= 1
                          ? '每個槽位至少須保留 1 條詞彙'
                          : '刪除此詞條'
                      }
                      className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-colors shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: EXPORT & RESET */}
          {activeTab === 'export' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">
                    匯出完整詞庫 JSON
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    備份你目前累計的所有 {totalCount.toLocaleString()} 條詞彙，方便換裝置使用或與團隊共享。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyExport}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                      copiedExport
                        ? 'bg-emerald-600 text-white'
                        : 'bg-zinc-900 text-white hover:bg-zinc-800'
                    }`}
                  >
                    {copiedExport ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>已複製完整 JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>複製完整 JSON</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadExport}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>下載 .json 備份檔</span>
                  </button>
                </div>

                <pre className="foundry-scroll max-h-56 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 font-mono text-[11.5px] leading-relaxed text-zinc-600">
                  {exportedJson}
                </pre>
              </div>

              <div className="border-t border-zinc-200 pt-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">
                      恢復原廠預設詞庫
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      將所有 20 個槽位還原為出廠預設的專家級詞條，會清除你自行匯入與手動新增的內容。
                    </p>
                  </div>

                  {!confirmingReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>恢復預設詞庫</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        確認恢復預設
                      </button>
                    </div>
                  )}
                </div>

                {resetDoneNotice && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Check className="h-4 w-4" />
                    已成功還原為出廠預設專家詞庫。
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
