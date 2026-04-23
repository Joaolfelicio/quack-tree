import { useEffect, useRef, useState } from 'react';
import { PRESET_META, PRESET_IDS } from '../lib/trees';
import type { TreeSource } from '../hooks/useTreeRunner';

interface Props {
  source: TreeSource;
  onChange: (source: TreeSource) => void;
}

export function TreeSelect({ source, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedLabel = source.type === 'preset'
    ? (PRESET_META.find(p => p.id === source.id)?.label ?? source.id)
    : `Random (${source.nodeCount} nodes)`;

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const nodeCount = source.type === 'random' ? source.nodeCount : 10;
  const seed = source.type === 'random' ? source.seed : 42;

  return (
    <div className="flex flex-col gap-3" ref={ref}>
      <label className="text-xs font-semibold uppercase tracking-wide text-pond-600 dark:text-pond-300">Tree</label>

      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-pond-200 bg-white/80 px-3 py-2 text-sm font-medium text-pond-800 transition hover:bg-white dark:border-pond-700 dark:bg-pond-800/60 dark:text-pond-100 dark:hover:bg-pond-800"
        >
          <span className="truncate">{selectedLabel}</span>
          <svg viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 shrink-0 text-pond-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">
            <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Tree presets"
            className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-pond-200 bg-white shadow-lg dark:border-pond-700 dark:bg-pond-900"
          >
            <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-pond-400 dark:text-pond-500">
              Presets
            </div>
            {PRESET_IDS.map(id => {
              const meta = PRESET_META.find(p => p.id === id)!;
              const isSelected = source.type === 'preset' && source.id === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => { onChange({ type: 'preset', id }); setOpen(false); }}
                  className={`flex w-full flex-col px-3 py-2 text-left transition hover:bg-pond-50 dark:hover:bg-pond-800 ${
                    isSelected ? 'bg-pond-100 dark:bg-pond-800' : ''
                  }`}
                >
                  <span className={`text-sm ${isSelected ? 'font-semibold text-pond-900 dark:text-pond-50' : 'text-pond-700 dark:text-pond-200'}`}>
                    {meta.label}
                  </span>
                  <span className="text-[10px] text-pond-400 dark:text-pond-500">{meta.description}</span>
                </button>
              );
            })}
            <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-pond-400 dark:text-pond-500">
              Random
            </div>
            <button
              type="button"
              role="option"
              aria-selected={source.type === 'random'}
              onClick={() => { onChange({ type: 'random', nodeCount, seed }); setOpen(false); }}
              className={`flex w-full px-3 py-2 text-left text-sm transition hover:bg-pond-50 dark:hover:bg-pond-800 ${
                source.type === 'random' ? 'bg-pond-100 font-semibold text-pond-900 dark:bg-pond-800 dark:text-pond-50' : 'text-pond-700 dark:text-pond-200'
              }`}
            >
              Random BST
            </button>
          </div>
        )}
      </div>

      {source.type === 'random' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-pond-500">Nodes: {source.nodeCount}</span>
            <input
              type="range" min={4} max={20} step={1}
              value={source.nodeCount}
              onChange={e => onChange({ ...source, nodeCount: Number(e.target.value) })}
            />
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...source, seed: Date.now() })}
            className="rounded-xl border border-pond-200 bg-pond-50/80 px-3 py-2 text-xs font-medium text-pond-600 transition hover:bg-pond-100 dark:border-pond-700 dark:bg-pond-800/60 dark:text-pond-300 dark:hover:bg-pond-800"
          >
            Generate random
          </button>
        </div>
      )}
    </div>
  );
}
