import type { TreeNode } from '../lib/tree';

export type NodeRole =
  | 'default'
  | 'current'
  | 'visited'
  | 'path'
  | 'found'
  | 'inserted'
  | 'deleted'
  | 'rotating'
  | 'compare'
  | 'done';

export type TreeEvent =
  | { type: 'visit-node'; nodeId: number }
  | { type: 'compare'; nodeId: number; direction: 'left' | 'right' | 'equal' }
  | { type: 'insert-node'; node: TreeNode; parentId: number | null }
  | { type: 'delete-node'; nodeId: number; replacedBy: number | null }
  | { type: 'swap-values'; nodeIdA: number; nodeIdB: number; oldA: number; oldB: number }
  | { type: 'rotate-left'; pivotId: number }
  | { type: 'rotate-right'; pivotId: number }
  | { type: 'update-height'; nodeId: number; newHeight: number; oldHeight: number }
  | { type: 'highlight-node'; nodeId: number; role: NodeRole }
  | { type: 'highlight-path'; nodeIds: number[] }
  | { type: 'mark-found'; nodeId: number }
  | { type: 'mark-done' };

export type AlgorithmCategory = 'traversal' | 'bst' | 'avl' | 'heap';

export interface AlgorithmComplexity {
  time: { best?: string; average: string; worst: string };
  space: string;
}

export interface TreeAlgorithmMeta {
  id: string;
  name: string;
  category: AlgorithmCategory;
  description: string;
  complexity: AlgorithmComplexity;
  stats: string[];
}

export type AlgorithmStats = Record<string, number>;

export interface TreeAlgorithm {
  meta: TreeAlgorithmMeta;
  run: (tree: import('../lib/tree').Tree, options?: AlgorithmOptions) => Generator<TreeEvent>;
}

export interface AlgorithmOptions {
  targetValue?: number;
}
