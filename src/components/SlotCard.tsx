import React, { useEffect, useRef, useState } from 'react';
import { Dices, Lock, Pencil, Pin, ShieldAlert, Unlock } from 'lucide-react';
import { SlotState } from '../types/foundry';

interface SlotCardProps {
  label: string;
  hint?: string;
  state: SlotState;
  badgeText?: string;
  onReroll: () => void;
  onToggleLock: () => void;
  onEdit: (nextValue: string) => void;
  rollTick: number;
  extraHeader?: React.ReactNode;
}

export const SlotCard: React.FC<SlotCardProps> = ({
  label,
  hint,
  state,
  badgeText,
  onReroll,
  onToggleLock,
  onEdit,
  rollTick,
  extraHeader,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(state.value);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(state.value);
  }, [state.value]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [isEditing]);

  const commitEdit = () => {
    setIsEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== state.value) {
      onEdit(trimmed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setDraft(state.value);
      setIsEditing(false);
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      commitEdit();
    }
  };

  return (
    <div
      className={`group relative rounded-xl border-2 p-3.5 shadow-sm transition-all duration-150 ${
        state.locked
          ? 'border-amber-400 bg-amber-50'
          : 'border-slate-300 bg-white hover:border-slate-400'
      }`}
    >
      {/* Top Row: Label + Unified Action Controls (📌 鎖定 / 🎲 重抽) */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-xs font-bold tracking-wide truncate ${
              state.locked ? 'text-amber-900' : 'text-slate-800'
            }`}
          >
            {label}
          </span>
          {badgeText && (
            <span className="inline-flex items-center rounded-md border border-teal-300 bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 shrink-0">
              {badgeText}
            </span>
          )}
          {state.isEdited && (
            <span className="inline-flex items-center rounded-md border border-indigo-300 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 shrink-0">
              ✏️ 已手改
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLock}
            aria-pressed={state.locked}
            title={state.locked ? '取消鎖定此槽位' : '鎖定此槽位，全部重骰時跳過'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
              state.locked
                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-xs'
                : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            {state.locked ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>已鎖定</span>
              </>
            ) : (
              <>
                <Pin className="h-3.5 w-3.5" />
                <span>鎖定</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReroll}
            disabled={state.locked}
            title={state.locked ? '槽位已鎖定，請先解鎖再重抽' : '單獨重抽此槽位'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
              state.locked
                ? 'border border-amber-200 bg-amber-100/60 text-amber-400 cursor-not-allowed'
                : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900'
            }`}
          >
            <Dices className="h-3.5 w-3.5" />
            <span>重抽</span>
          </button>
        </div>
      </div>

      {/* Optional Extra Header (e.g. 4 Visual Style Pool Pills) */}
      {extraHeader && <div className="mb-2.5">{extraHeader}</div>}

      {/* Editable Content Area */}
      {isEditing ? (
        <div className="space-y-1.5">
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder={hint || '直接輸入自訂靈感文字...'}
            className="w-full resize-y rounded-lg border-2 border-slate-900 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none"
          />
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>點選外部完成修改 · Esc 取消 · Ctrl+Enter 儲存</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                commitEdit();
              }}
              className="rounded-md bg-slate-900 px-2.5 py-0.5 font-bold text-white hover:bg-slate-800"
            >
              完成
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsEditing(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsEditing(true);
            }
          }}
          title="點擊文字即可直接手改"
          className={`relative cursor-text rounded-lg border px-3 py-2.5 text-sm font-medium leading-relaxed transition-colors ${
            state.locked
              ? 'border-amber-300/80 bg-white/85 text-slate-900 hover:border-amber-500'
              : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-slate-400 hover:bg-white'
          }`}
        >
          <p
            key={`${rollTick}-${state.value.slice(0, 12)}`}
            className="pr-6 break-words"
          >
            {state.value || (
              <span className="italic text-slate-400">
                （空值，點擊此處可直接輸入）
              </span>
            )}
          </p>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 text-slate-400 opacity-60 transition-opacity group-hover:opacity-100"
          >
            <Pencil className="h-3.5 w-3.5" />
          </span>
        </div>
      )}

      {/* Optional English cue preview (for AV slots) */}
      {state.en && !state.isEdited && (
        <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] leading-snug text-slate-600">
          <span className="mr-1.5 font-sans text-[10px] font-bold uppercase text-teal-700">
            EN
          </span>
          {state.en}
        </p>
      )}

      {/* Optional Private Note (UI-only, NEVER compiled into any Prompt output) */}
      {state.note && !state.isEdited && (
        <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-amber-300/80 bg-amber-50/80 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <div>
            <span className="font-bold">私密備忘（絕不輸出）：</span>
            <span>{state.note}</span>
          </div>
        </div>
      )}

      {/* Hint */}
      {hint && !state.en && !state.note && (
        <p className="mt-1.5 text-[11px] text-slate-500">{hint}</p>
      )}
    </div>
  );
};
