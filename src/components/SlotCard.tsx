import React, { useEffect, useRef } from 'react';
import { Dices, Lock, Sparkles, Unlock } from 'lucide-react';
import { SlotDefinition, SlotState } from '../types/foundry';

interface SlotCardProps {
  definition: SlotDefinition;
  state: SlotState;
  poolCount: number;
  rollTick: number;
  onToggleLock: () => void;
  onReroll: () => void;
  onChangeValue: (nextValue: string) => void;
  synesthesiaActive?: boolean;
  compact?: boolean;
}

export const SlotCard: React.FC<SlotCardProps> = ({
  definition,
  state,
  poolCount,
  rollTick,
  onToggleLock,
  onReroll,
  onChangeValue,
  synesthesiaActive = false,
  compact = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea height to fit content cleanly without scrollbars
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.max(el.scrollHeight, compact ? 46 : 52)}px`;
  }, [state.value, compact]);

  return (
    <div
      className={`rounded-xl border transition-all duration-150 ${
        state.locked
          ? 'border-amber-400 bg-amber-50/45 shadow-[0_0_0_1px_rgba(245,158,11,0.18)]'
          : 'border-zinc-200/90 bg-white hover:border-zinc-300'
      }`}
    >
      {/* Top Row: Label + Synesthesia tag + Explicit Lock & Reroll buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <span className="text-xs font-semibold tracking-tight text-zinc-700">
            {definition.label}
          </span>
          <span className="text-[11px] text-zinc-400 tabular-nums">
            · {poolCount} 條
          </span>
          {state.isEdited && (
            <span className="text-[11px] font-medium text-blue-600">
              · 已手改
            </span>
          )}
          {synesthesiaActive && (
            <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 border border-violet-200 px-2 py-0.5 text-[11px] font-semibold text-violet-700 whitespace-nowrap">
              <Sparkles className="h-3 w-3 shrink-0" />
              通感轉譯 (Synesthesia)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLock}
            aria-pressed={state.locked}
            title={state.locked ? '點擊解鎖此槽' : '鎖定此槽（全部重骰時會跳過）'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
              state.locked
                ? 'bg-amber-500 text-white hover:bg-amber-600'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900'
            }`}
          >
            {state.locked ? (
              <>
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>已鎖定</span>
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5 shrink-0" />
                <span>鎖定</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReroll}
            disabled={state.locked}
            title={state.locked ? '已鎖定中，請先解鎖後再重骰' : '單獨重骰此槽'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
              state.locked
                ? 'bg-zinc-100/70 text-zinc-300 cursor-not-allowed'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-900 hover:text-white'
            }`}
          >
            <Dices className="h-3.5 w-3.5 shrink-0" />
            <span>重骰</span>
          </button>
        </div>
      </div>

      {/* Editable Content Area: direct click-to-edit */}
      <div className="px-3 pb-3">
        <textarea
          ref={textareaRef}
          key={`${definition.key}-${rollTick}`}
          value={state.value}
          onChange={(e) => onChangeValue(e.target.value)}
          rows={2}
          aria-label={definition.label}
          placeholder={`點擊輸入自訂${definition.label}...`}
          className={`w-full resize-none rounded-lg px-2 py-1.5 text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-900/15 ${
            state.locked
              ? 'bg-transparent hover:bg-amber-100/40 focus:bg-white'
              : 'bg-transparent hover:bg-zinc-50 focus:bg-white'
          }`}
        />

        {synesthesiaActive ? (
          <p className="mt-1 px-2 text-xs leading-relaxed text-violet-700/90">
            圖像專家模式已自動啟用通感指令：AI 會將這段聽覺地景與節奏轉譯為畫面的筆觸密度、線條張力與視覺節拍。
          </p>
        ) : (
          <p className="mt-0.5 px-2 text-[11px] text-zinc-400">
            {definition.shortHint} · 點擊文字可直接手改
          </p>
        )}
      </div>
    </div>
  );
};
