import React, { useState } from 'react';
import {
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CompiledPromptResult,
  ShortPromptLangMode,
  ShortPromptResult,
  ShortPromptStyleMode,
} from '../types/foundry';

interface PromptPreviewPanelProps {
  compiled: CompiledPromptResult;
  shortPrompt: ShortPromptResult;
  shortPromptLangMode: ShortPromptLangMode;
  onChangeShortPromptLangMode: (mode: ShortPromptLangMode) => void;
  shortPromptStyleMode: ShortPromptStyleMode;
  onChangeShortPromptStyleMode: (mode: ShortPromptStyleMode) => void;
  contextBadges: string[];
}

export const PromptPreviewPanel: React.FC<PromptPreviewPanelProps> = ({
  compiled,
  shortPrompt,
  shortPromptLangMode,
  onChangeShortPromptLangMode,
  shortPromptStyleMode,
  onChangeShortPromptStyleMode,
  contextBadges,
}) => {
  const [activeTab, setActiveTab] = useState<'protocol' | 'short'>('protocol');
  const [copiedProtocol, setCopiedProtocol] = useState(false);
  const [copiedShort, setCopiedShort] = useState(false);
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({
    seed: true,
    constitution: false,
    framework: true,
    protocol: true,
  });

  const copyText = async (text: string, which: 'protocol' | 'short') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    if (which === 'protocol') {
      setCopiedProtocol(true);
      window.setTimeout(() => setCopiedProtocol(false), 2000);
    } else {
      setCopiedShort(true);
      window.setTimeout(() => setCopiedShort(false), 2000);
    }
  };

  const toggleBlock = (id: string) => {
    setExpandedBlocks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const b of compiled.blocks) next[b.id] = true;
    setExpandedBlocks(next);
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    for (const b of compiled.blocks) next[b.id] = b.id === 'seed';
    setExpandedBlocks(next);
  };

  return (
    <aside className="rounded-2xl border-2 border-slate-300 border-t-4 border-t-slate-800 bg-white shadow-sm overflow-hidden">
      {/* Header & Dual Output Tabs */}
      <div className="border-b-2 border-slate-200 bg-slate-50 px-4 pt-4 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
              即時雙軌編譯輸出台
            </h2>
            <p className="text-[11px] text-slate-600">
              左側任何抽卡、手改或模式切換皆即時編譯（私密 note 嚴格過濾）
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {contextBadges.map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('protocol')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all ${
              activeTab === 'protocol'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Brain className="h-4 w-4 shrink-0" />
            <span>🧠 深度推演協議</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('short')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all ${
              activeTab === 'short'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Zap className="h-4 w-4 shrink-0" />
            <span>⚡ 一鍵直出短 Prompt</span>
          </button>
        </div>
      </div>

      {/* TAB 1: 深度推演協議 */}
      {activeTab === 'protocol' && (
        <div className="p-4 space-y-3.5">
          {/* Primary Copy CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(compiled.fullText, 'protocol')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${
                copiedProtocol
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.99]'
              }`}
            >
              {copiedProtocol ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>已複製完整深度推演協議！可直接貼給 AI</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>複製完整深度推演協議</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-600 px-0.5">
            <span className="tabular-nums font-medium">
              共 {compiled.blocks.length} 大區塊 · {compiled.fullText.length.toLocaleString()} 字
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="font-bold text-slate-700 hover:text-slate-950 underline underline-offset-2"
              >
                全部展開
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={collapseAll}
                className="font-bold text-slate-700 hover:text-slate-950 underline underline-offset-2"
              >
                精簡收合
              </button>
            </div>
          </div>

          {/* 4 Compiled Blocks */}
          <div className="foundry-scroll max-h-[calc(100vh-300px)] space-y-2.5 overflow-y-auto pr-1">
            {compiled.blocks.map((block, idx) => {
              const isOpen = !!expandedBlocks[block.id];
              return (
                <div
                  key={block.id}
                  className="rounded-xl border-2 border-slate-200 bg-slate-50/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleBlock(block.id)}
                    className="flex w-full items-center justify-between gap-2 bg-white px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-900 text-[10px] font-extrabold text-white shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 truncate">
                          {block.title}
                        </span>
                      </div>
                      <p className="mt-0.5 pl-7 text-[11px] text-slate-600 truncate">
                        {block.subtitle}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <pre className="border-t border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                      {block.content}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: 一鍵直出短 Prompt */}
      {activeTab === 'short' && (
        <div className="p-4 space-y-3.5">
          {/* Style Mode Toggle: 純無字單一意境 vs 實驗與載體 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeShortPromptStyleMode('atmospheric_scene')}
              className={`rounded-xl border-2 px-3 py-2 text-left transition-all ${
                shortPromptStyleMode === 'atmospheric_scene'
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              <div className="text-xs font-extrabold">🌙 純無字單一意境</div>
              <p
                className={`mt-0.5 text-[10.5px] ${
                  shortPromptStyleMode === 'atmospheric_scene'
                    ? 'text-teal-100'
                    : 'text-slate-500'
                }`}
              >
                全幅完整構圖 · 嚴禁印出中文大字與切格
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeShortPromptStyleMode('experimental_collision')
              }
              className={`rounded-xl border-2 px-3 py-2 text-left transition-all ${
                shortPromptStyleMode === 'experimental_collision'
                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              <div className="text-xs font-extrabold">🔥 實驗與載體</div>
              <p
                className={`mt-0.5 text-[10.5px] ${
                  shortPromptStyleMode === 'experimental_collision'
                    ? 'text-slate-300'
                    : 'text-slate-500'
                }`}
              >
                保留海報／標籤載體與分鏡構圖碰撞
              </p>
            </button>
          </div>

          {/* Tool Badge + Language Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-slate-50 p-2.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-teal-700 shrink-0" />
              <span className="text-xs font-extrabold text-slate-900">
                語法適配：{shortPrompt.toolLabel}
              </span>
            </div>

            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => onChangeShortPromptLangMode('mixed_zh_en')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  shortPromptLangMode === 'mixed_zh_en'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                中英混排主體
              </button>
              <button
                type="button"
                onClick={() => onChangeShortPromptLangMode('en_only')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  shortPromptLangMode === 'en_only'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                純英文視聽組裝
              </button>
            </div>
          </div>

          {shortPrompt.notice && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{shortPrompt.notice}</span>
            </div>
          )}

          {/* Primary Copy Short Prompt CTA */}
          <button
            type="button"
            onClick={() => copyText(shortPrompt.promptText, 'short')}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${
              copiedShort
                ? 'bg-emerald-600 text-white'
                : 'bg-teal-700 text-white hover:bg-teal-800 active:scale-[0.99]'
            }`}
          >
            {copiedShort ? (
              <>
                <Check className="h-4 w-4" />
                <span>已複製直出短 Prompt！可直接貼去生圖</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>複製直出短 Prompt（免經 LLM）</span>
              </>
            )}
          </button>

          <div className="rounded-xl border-2 border-slate-300 bg-slate-950 p-4 text-slate-100 shadow-inner">
            <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
              <span className="font-mono font-bold text-teal-400">
                DIRECT IMAGE PROMPT
              </span>
              <span className="tabular-nums">
                {shortPrompt.promptText.length} chars
              </span>
            </div>
            <pre className="foundry-scroll max-h-[calc(100vh-390px)] overflow-y-auto font-mono text-xs leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
              {shortPrompt.promptText}
            </pre>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-600">
            提示：此短 Prompt 免經聊天型 LLM 轉譯，直接依照「{shortPrompt.toolLabel}」結構規則組裝反寫實視覺參數（已自動套用正向媒材壓制，且絕不包含任何私密備忘 note）。
          </p>
        </div>
      )}
    </aside>
  );
};
