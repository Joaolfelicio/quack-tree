import { fromArray, bstInsertNode, emptyTree, computeLayout, type Tree } from './tree';

export type PresetId =
  | 'balanced-15'
  | 'unbalanced-7'
  | 'avl-ready'
  | 'min-heap-7'
  | 'empty-bst'
  | 'search-target'
  | 'delete-cases'
  | 'deep-avl';

export const PRESET_IDS: PresetId[] = [
  'balanced-15',
  'unbalanced-7',
  'avl-ready',
  'min-heap-7',
  'empty-bst',
  'search-target',
  'delete-cases',
  'deep-avl',
];

export interface PresetMeta {
  id: PresetId;
  label: string;
  description: string;
}

export const PRESET_META: PresetMeta[] = [
  { id: 'balanced-15',  label: 'Balanced BST (15)',    description: 'Balanced 15-node BST, great for traversals' },
  { id: 'unbalanced-7', label: 'Unbalanced BST (7)',   description: 'Right-skewed tree showing why balancing matters' },
  { id: 'avl-ready',    label: 'AVL-ready (11)',        description: 'Nearly balanced — triggers rotations on insert' },
  { id: 'min-heap-7',   label: 'Min-Heap (7)',          description: 'Valid min-heap for heap operations' },
  { id: 'empty-bst',    label: 'Empty tree',            description: 'Start with an empty tree and watch inserts' },
  { id: 'search-target',label: 'Search target (9)',     description: 'BST with a target value embedded mid-tree' },
  { id: 'delete-cases', label: 'Delete cases (9)',      description: 'Covers leaf, 1-child, and 2-child delete cases' },
  { id: 'deep-avl',     label: 'Deep AVL (15)',         description: 'Deeper tree for double-rotation scenarios' },
];

export function getPreset(id: PresetId): Tree {
  switch (id) {
    case 'balanced-15':
      // Perfect BST: 8 at root, balanced left and right
      return fromArray([8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15], 'bst');

    case 'unbalanced-7':
      // Right-skewed: 1 → 2 → 3 → 4 → 5 → 6 → 7
      return fromArray([1, 2, 3, 4, 5, 6, 7], 'bst');

    case 'avl-ready':
      // Nearly balanced — insert of 15 will cause rotations
      return fromArray([10, 5, 15, 3, 7, 12, 20, 1, 4, 6, 8], 'avl');

    case 'min-heap-7':
      return fromArray([1, 3, 2, 7, 4, 6, 5], 'heap');

    case 'empty-bst': {
      const t = emptyTree('bst');
      return t;
    }

    case 'search-target':
      // BST with target value 42 embedded
      return fromArray([50, 25, 75, 12, 42, 60, 90, 6, 18, 35, 48], 'bst');

    case 'delete-cases':
      // Covers leaf (3), 1-child (7), 2-children (5)
      return fromArray([5, 2, 7, 1, 3, 6, 9, 8, 10], 'bst');

    case 'deep-avl':
      // Deeper AVL tree that triggers double rotations
      return fromArray([20, 10, 30, 5, 15, 25, 35, 3, 7, 12, 17, 22, 27, 32, 37], 'avl');

    default:
      return fromArray([8, 4, 12, 2, 6, 10, 14], 'bst');
  }
}

export function generateRandomBST(nodeCount: number, seed: number): Tree {
  const t = emptyTree('bst');
  const rng = mulberry32(seed);
  const used = new Set<number>();
  let inserted = 0;
  while (inserted < nodeCount) {
    const v = Math.floor(rng() * nodeCount * 3) + 1;
    if (!used.has(v)) {
      used.add(v);
      bstInsertNode(t, v);
      inserted++;
    }
  }
  computeLayout(t);
  return t;
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
