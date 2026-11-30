import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_SLOT_DEFINITIONS,
  SLOT_DEFINITION_MAP,
  WORDBANK_MODAL_GROUPS,
} from '../data/engines';
import { SlotKey, WordbankData } from '../types/foundry';
import {
  buildReferenceDeconstructPrompt,
  buildRestockPrompt,
  compactEntry,
  countTotalEntries,
  getEntryEn,
  getEntryNote,
  getEntryZh,
  ImportValidationResult,
  validateAndMergeImportJson,
} from '../utils/wordbankStorage';

interface WordbankModalProps {
  isOpen: boolean;
  onClose: () => void;
  wordbank: WordbankData;
  onUpdateWordbank: (nextWordbank: WordbankData) => void;
  onResetWordbank: () => void;
}

type ModalTab = 'browse' | 'restock' | 'import' | 'backup';
type RestockKind = 'standard' | 'deconstruct';

export const WordbankModal: React.FC<WordbankModalProps> = ({
  isOpen,
  onClose,
  wordbank,
  onUpdateWordbank,
  onResetWordbank,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('browse');
  const [selectedSlot, setSelectedSlot] = useState<SlotKey>('av_style_2d');

  // 新增單條詞庫欄位
  const [newZh, setNewZh] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newNote, setNewNote] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  // 補貨 Prompt
  const [restockKind, setRestockKind] = useState<RestockKind>('standard');
  const [restockTarget, setRestockTarget] = useState<'all' | SlotKey>('all');
  const [copiedRestock, setCopiedRestock] = useState(false);

  // 匯入 JSON
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] =
    useState<ImportValidationResult | null>(null);

  // 備份與重設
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

  const totalEntries = useMemo(() => countTotalEntries(wordbank), [wordbank]);
  const selectedSlotDef = SLOT_DEFINITION_MAP[selectedSlot];
  const selectedEntries = wordbank[selectedSlot] ?? [];

  const restockPromptText = useMemo(
    () =>
      restockKind === 'standard'
        ? buildRestockPrompt(restockTarget)
        : buildReferenceDeconstructPrompt(restockTarget),
    [restockKind, restockTarget]
  );

  const exportedJson = useMemo(
    () => JSON.stringify(wordbank, null, 2),
    [wordbank]
  );

  if (!isOpen) return null;

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const zh = newZh.trim();
    if (!zh) {
      setAddError('請先輸入繁體中文詞條（zh）。');
      return;
    }
    const duplicate = selectedEntries.some((item) => getEntryZh(item) === zh);
    if (duplicate) {
      setAddError('此槽位中已存在完全相同的中文詞條。');
      return;
    }

    const entry = compactEntry({
      zh,
      en: newEn.trim() || undefined,
      note: newNote.trim() || undefined,
    });

    const next: WordbankData = {
      ...wordbank,
      [selectedSlot]: [entry, ...selectedEntries],
    };
    onUpdateWordbank(next);
    setNewZh('');
    setNewEn('');
    setNewNote('');
    setAddError(null);
  };

  const handleDeleteEntry = (zhToDelete: string) => {
    if (selectedEntries.length <= 1) {
      setAddError('每個槽位至少需保留 1 筆詞條，以免抽卡空白。');
      return;
    }
    const next: WordbankData = {
      ...wordbank,
      [selectedSlot]: selectedEntries.filter(
        (item) => getEntryZh(item) !== zhToDelete
      ),
    };
    onUpdateWordbank(next);
    setAddError(null);
  };

  const handleCopyRestock = async () => {
    await copyToClipboard(restockPromptText);
    setCopiedRestock(true);
    window.setTimeout(() => setCopiedRestock(false), 2000);
  };

  const handleMergeImport = () => {
    const result = validateAndMergeImportJson(importText, wordbank);
    setImportResult(result);
    if (result.ok && result.mergedWordbank) {
      onUpdateWordbank(result.mergedWordbank);
      if (result.addedCount > 0) {
        setImportText('');
      }
    }
  };

  const handleCopyExport = async () => {
    await copyToClipboard(exportedJson);
    setCopiedExport(true);
    window.setTimeout(() => setCopiedExport(false), 2000);
  };

  const handleDownloadExport = () => {
    const blob = new Blob([exportedJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seed-foundry-wordbank-v2-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    onResetWordbank();
    setConfirmingReset(false);
    setResetDoneNotice(true);
    window.setTimeout(() => setResetDoneNotice(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="詞庫管理與 AI 補貨中心"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-slate-400 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                V2.1 雙語詞庫管理與 AI 補貨中心
              </h2>
              <p className="text-xs text-slate-600 tabular-nums">
                共 {ALL_SLOT_DEFINITIONS.length} 個槽位 · 目前收錄{' '}
                <strong className="text-slate-900">{totalEntries}</strong> 筆詞條（支援 zh / en / 私密 note）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-900 hover:text-white transition-colors"
            aria-label="關閉視窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-white px-5 py-3">
          {(
            [
              { id: 'browse', label: '詞條瀏覽與編輯' },
              { id: 'restock', label: 'AI 補貨 / 拆圖 Prompt' },
              { id: 'import', label: 'JSON 匯入合併' },
              { id: 'backup', label: '備份與還原預設' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="foundry-scroll flex-1 overflow-y-auto p-5">
          {/* TAB 1: 瀏覽與編輯 */}
          {activeTab === 'browse' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[260px_1fr]">
              {/* Slot Sidebar */}
              <div className="foundry-scroll max-h-[58vh] space-y-4 overflow-y-auto pr-1">
                {WORDBANK_MODAL_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <h3 className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {group.title}
                    </h3>
                    <div className="space-y-1">
                      {group.slotKeys.map((key) => {
                        const def = SLOT_DEFINITION_MAP[key];
                        const count = wordbank[key]?.length ?? 0;
                        const active = selectedSlot === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setSelectedSlot(key);
                              setAddError(null);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                              active
                                ? 'bg-slate-900 text-white'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <span className="truncate">{def.label}</span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums shrink-0 ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white text-slate-600 border border-slate-200'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Editor + Entry List */}
              <div className="space-y-4">
                <div className="rounded-xl border-2 border-slate-300 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {selectedSlotDef.label}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {selectedSlotDef.shortHint}
                      </p>
                    </div>
                    <span className="rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                      {selectedSlot}
                    </span>
                  </div>

                  {/* Add Form */}
                  <form onSubmit={handleAddEntry} className="mt-3 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        繁體中文詞條（zh，必填）
                      </label>
                      <input
                        type="text"
                        value={newZh}
                        onChange={(e) => setNewZh(e.target.value)}
                        placeholder="輸入具體、具畫面感或物理細節的繁中詞條..."
                        className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          精準英文渲染描述（en，
                          {selectedSlotDef.suggestEnglish ? '建議填寫' : '選填'}）
                        </label>
                        <input
                          type="text"
                          value={newEn}
                          onChange={(e) => setNewEn(e.target.value)}
                          placeholder="e.g. matte gouache texture, bold ink..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-amber-800 mb-1">
                          私密出處備忘（note，絕不輸出至 Prompt）
                        </label>
                        <input
                          type="text"
                          value={newNote}
                          onChange={(e) => setNewNote(e.target.value)}
                          placeholder="例：參考某作品第 3 章雨夜配色（僅自己看）"
                          className="w-full rounded-lg border border-amber-300 bg-amber-50/50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
                        />
                      </div>
                    </div>

                    {addError && (
                      <p className="flex items-center gap-1.5 text-xs font-bold text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{addError}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>新增至「{selectedSlotDef.label}」</span>
                    </button>
                  </form>
                </div>

                {/* Entries List */}
                <div className="foundry-scroll max-h-[38vh] space-y-2 overflow-y-auto pr-1">
                  {selectedEntries.map((entry, idx) => {
                    const zh = getEntryZh(entry);
                    const en = getEntryEn(entry);
                    const note = getEntryNote(entry);
                    return (
                      <div
                        key={`${selectedSlot}-${idx}-${zh.slice(0, 12)}`}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-300 bg-white p-3 hover:border-slate-400"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-bold leading-relaxed text-slate-900 break-words">
                            {zh}
                          </p>
                          {en && (
                            <p className="font-mono text-[11px] text-teal-800 bg-teal-50 border border-teal-200 rounded px-2 py-0.5 break-words">
                              EN: {en}
                            </p>
                          )}
                          {note && (
                            <p className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-300 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                              <ShieldAlert className="h-3 w-3 shrink-0 text-amber-600" />
                              <span>私密備忘：{note}</span>
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(zh)}
                          title="刪除此詞條"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI 補貨 / 拆圖 Prompt */}
          {activeTab === 'restock' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setRestockKind('standard')}
                  className={`flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                    restockKind === 'standard'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold">
                      📦 常規專家詞條補貨 Prompt
                    </div>
                    <p
                      className={`mt-1 text-[11px] ${
                        restockKind === 'standard'
                          ? 'text-slate-300'
                          : 'text-slate-600'
                      }`}
                    >
                      請外部 AI 批次產出符合 V2.1 雙語結構（zh + en）的合法 JSON 詞庫。
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRestockKind('deconstruct')}
                  className={`flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                    restockKind === 'deconstruct'
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <ImageIcon className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold">
                      🎨 截圖／作品拆解成無名氏詞條 Prompt
                    </div>
                    <p
                      className={`mt-1 text-[11px] ${
                        restockKind === 'deconstruct'
                          ? 'text-teal-100'
                          : 'text-slate-600'
                      }`}
                    >
                      貼上參考圖或作品名，去作品名化拆解純技法詞條，並自動把原出處塞進私密 note。
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-50 p-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="restock-target-select"
                    className="text-xs font-extrabold text-slate-800"
                  >
                    目標槽位：
                  </label>
                  <select
                    id="restock-target-select"
                    value={restockTarget}
                    onChange={(e) =>
                      setRestockTarget(e.target.value as 'all' | SlotKey)
                    }
                    className="rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="all">全部適用槽位（綜合批次）</option>
                    {ALL_SLOT_DEFINITIONS.map((def) => (
                      <option key={def.key} value={def.key}>
                        {def.label} ({def.key})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleCopyRestock}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                    copiedRestock
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {copiedRestock ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>已複製 Prompt！</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>複製此補貨 Prompt</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="foundry-scroll max-h-[44vh] overflow-y-auto rounded-xl border-2 border-slate-300 bg-slate-950 p-4 font-mono text-[11.5px] leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
                {restockPromptText}
              </pre>
            </div>
          )}

          {/* TAB 3: JSON 匯入合併 */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed">
                貼上 AI 產出或先前備份的 JSON（支援純字串陣列或{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-slate-900 border border-slate-200">
                  {'{ "zh": "...", "en": "...", "note": "..." }'}
                </code>{' '}
                物件陣列）。系統會自動驗證格式並依中文去重合併，不會覆蓋既有詞條。
              </div>

              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={10}
                placeholder={`例如：\n{\n  "av_style_2d": [\n    {\n      "zh": "粗獷沾水筆墨線搭配水彩滲色",\n      "en": "bold dip-pen ink lines with bleeding watercolor washes",\n      "note": "參考某繪本內頁"\n    }\n  ]\n}`}
                className="w-full rounded-xl border-2 border-slate-300 bg-white p-3.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
              />

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleMergeImport}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors"
                >
                  <Upload className="h-4 w-4" />
                  <span>驗證並合併匯入</span>
                </button>
              </div>

              {importResult && (
                <div
                  className={`rounded-xl border-2 p-3.5 text-xs font-medium ${
                    importResult.ok
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                      : 'border-red-400 bg-red-50 text-red-900'
                  }`}
                >
                  {importResult.ok ? (
                    <div className="space-y-1">
                      <p className="font-extrabold">
                        ✅ 匯入成功！新增 {importResult.addedCount} 筆詞條（略過{' '}
                        {importResult.duplicateCount} 筆重複）。
                      </p>
                      {importResult.affectedSlots.length > 0 && (
                        <p>
                          更新槽位：
                          {importResult.affectedSlots
                            .map((k) => SLOT_DEFINITION_MAP[k]?.label ?? k)
                            .join('、')}
                        </p>
                      )}
                      {importResult.ignoredKeys.length > 0 && (
                        <p className="text-amber-800">
                          已忽略不相容鍵名：{importResult.ignoredKeys.join('、')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="font-bold">❌ {importResult.error}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: 備份與還原預設 */}
          {activeTab === 'backup' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyExport}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-colors ${
                      copiedExport
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {copiedExport ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>已複製完整 V2.1 JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>複製完整 V2.1 JSON</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadExport}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>下載 .json 備份檔</span>
                  </button>
                </div>

                <pre className="foundry-scroll max-h-56 overflow-y-auto rounded-xl border-2 border-slate-300 bg-slate-50 p-3.5 font-mono text-[11px] leading-relaxed text-slate-700">
                  {exportedJson}
                </pre>
              </div>

              <div className="border-t-2 border-slate-200 pt-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-slate-300 bg-slate-50 p-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      恢復 V2.1 原廠預設詞庫
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      將全部 {ALL_SLOT_DEFINITIONS.length} 個槽位還原為 V2.1 出廠專家級詞庫，會清除你自行新增與匯入的詞條。
                    </p>
                  </div>

                  {!confirmingReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-red-300 bg-white px-4 py-2 text-xs font-extrabold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>恢復預設詞庫</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-red-700"
                      >
                        確認恢復預設
                      </button>
                    </div>
                  )}
                </div>

                {resetDoneNotice && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Check className="h-4 w-4" />
                    已成功還原為 V2.1 出廠預設專家詞庫。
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
