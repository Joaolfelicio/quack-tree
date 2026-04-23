import { useEffect, useRef, useState } from 'react';
import { ALGORITHMS } from '../algorithms';
import type { AlgorithmCategory } from '../algorithms/types';

const CATEGORY_LABELS: Record<AlgorithmCategory, string> = {
  traversal: 'Traversals',
  bst: 'BST Operations',
  avl: 'AVL Tree',
  heap: 'Heap',
};

interface Props {
  selectedId: string;
  onChange: (id: string) => void;
}

export function AlgorithmSelect({ selectedId, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = ALGORITHMS.find(a => a.meta.id === selectedId);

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

  const categories = Array.from(new Set(ALGORITHMS.map(a => a.meta.category))) as AlgorithmCategory[];

  return (
    <div className="flex flex-col gap-2" ref={ref}>
      <label className="text-xs font-semibold uppercase tracking-wide text-pond-600 dark:text-pond-300">Algorithm</label>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-pond-200 bg-white/80 px-3 py-2 text-sm font-medium text-pond-800 transition hover:bg-white dark:border-pond-700 dark:bg-pond-800/60 dark:text-pond-100 dark:hover:bg-pond-800"
        >
          <span className="truncate">{selected?.meta.name ?? 'Select algorithm'}</span>
          <svg viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 shrink-0 text-pond-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">
            <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Algorithms"
            className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-pond-200 bg-white shadow-lg dark:border-pond-700 dark:bg-pond-900"
          >
            {categories.map(cat => (
              <div key={cat}>
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-pond-400 dark:text-pond-500">
                  {CATEGORY_LABELS[cat]}
                </div>
                {ALGORITHMS.filter(a => a.meta.category === cat).map(algo => (
                  <button
                    key={algo.meta.id}
                    type="button"
                    role="option"
                    aria-selected={algo.meta.id === selectedId}
                    onClick={() => { onChange(algo.meta.id); setOpen(false); }}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition hover:bg-pond-50 dark:hover:bg-pond-800 ${
                      algo.meta.id === selectedId
                        ? 'bg-pond-100 font-semibold text-pond-900 dark:bg-pond-800 dark:text-pond-50'
                        : 'text-pond-700 dark:text-pond-200'
                    }`}
                  >
                    {algo.meta.name}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
