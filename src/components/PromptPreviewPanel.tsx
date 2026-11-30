import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  Layers,
} from 'lucide-react';
import { CompiledPromptResult, InteractionMode, MediaMode } from '../types/foundry';
import { INTERACTION_MODE_META, MEDIA_MODE_META } from '../data/engines';

interface PromptPreviewPanelProps {
  compiled: CompiledPromptResult;
  mediaMode: MediaMode;
  interactionMode: InteractionMode;
  totalWordbankCount: number;
  onOpenWordbank: () => void;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const PromptPreviewPanel: React.FC<PromptPreviewPanelProps> = ({
  compiled,
  mediaMode,
  interactionMode,
  totalWordbankCount,
  onOpenWordbank,
}) => {
  const [viewMode, setViewMode] = useState<'structured' | 'raw'>('structured');
  const [copied, setCopied] = useState(false);
  const [collapsedBlocks, setCollapsedBlocks] = useState<Record<string, boolean>>({});

  const activeMedia = MEDIA_MODE_META.find((m) => m.id === mediaMode);
  const activeInteraction = INTERACTION_MODE_META.find(
    (m) => m.id === interactionMode
  );

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(compiled.fullText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const toggleBlock = (id: string) => {
    setCollapsedBlocks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside className="lg:sticky lg:top-5 flex flex-col rounded-2xl border border-zinc-200 bg-white lg:max-h-[calc(100vh-2.5rem)] overflow-hidden">
      {/* Header with Wordbank button on top-right */}
      <div className="flex items-start justify-between gap-3 border-b border-zinc-200/80 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight text-zinc-900">
            即時 AI 協議預覽
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
            <span>
              {activeMedia?.icon} {activeMedia?.shortTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeInteraction?.code}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {compiled.fullText.length.toLocaleString()} 字
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWordbank}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span>詞庫管理／補貨</span>
          <span className="text-zinc-400 font-normal tabular-nums">
            ({totalWordbankCount})
          </span>
        </button>
      </div>

      {/* Primary Copy CTA + View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-100 bg-zinc-50/70 px-5 py-3">
        <button
          type="button"
          onClick={handleCopy}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-zinc-900 ${
            copied
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-900 text-white hover:bg-zinc-800 active:scale-[0.99]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 shrink-0" />
              <span>已複製協議 Prompt！</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" />
              <span>一鍵複製協議 Prompt</span>
            </>
          )}
        </button>

        <div
          role="tablist"
          aria-label="預覽模式切換"
          className="inline-flex items-center rounded-lg bg-zinc-200/70 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'structured'}
            onClick={() => setViewMode('structured')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'structured'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>結構預覽</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'raw'}
            onClick={() => setViewMode('raw')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'raw'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0" />
            <span>純文字</span>
          </button>
        </div>
      </div>

      {/* Scrollable Prompt Content */}
      <div className="foundry-scroll flex-1 overflow-y-auto px-5 py-4">
        {viewMode === 'structured' ? (
          <div className="divide-y divide-zinc-200/80">
            {compiled.blocks.map((block, idx) => {
              const isCollapsed = !!collapsedBlocks[block.id];
              return (
                <section
                  key={block.id}
                  className={idx === 0 ? 'pb-4' : 'py-4 last:pb-1'}
                >
                  <button
                    type="button"
                    onClick={() => toggleBlock(block.id)}
                    className="group flex w-full items-start justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold tracking-tight text-zinc-900 group-hover:text-blue-700 transition-colors">
                        {block.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500">
                        {block.subtitle}
                      </div>
                    </div>
                    <span className="mt-0.5 rounded-md p-1 text-zinc-400 group-hover:bg-zinc-100 group-hover:text-zinc-700 transition-colors shrink-0">
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <pre className="mt-2.5 whitespace-pre-wrap break-words font-mono text-[12.5px] leading-[1.7] text-zinc-700 bg-zinc-50/90 border border-zinc-200/70 rounded-xl p-3.5">
                      {block.content}
                    </pre>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-[1.7] text-zinc-800 bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            {compiled.fullText}
          </pre>
        )}
      </div>

      {/* Subtle Footer Usage Tip */}
      <div className="border-t border-zinc-100 bg-zinc-50/60 px-5 py-2.5 text-[11px] text-zinc-500">
        {interactionMode === 'interview' ? (
          <span>
            貼入任意 AI 聊天室後，AI 會先提出 2 個硬圓提案破冰；隨時輸入{' '}
            <strong className="font-semibold text-zinc-800">拍板</strong>{' '}
            即可直接編譯最終成品。
          </span>
        ) : (
          <span>
            貼入任意 AI 聊天室後，AI 將先自審打槍平庸點子，再直接輸出完整初版成品與 3 個升級方向。
          </span>
        )}
      </div>
    </aside>
  );
};
