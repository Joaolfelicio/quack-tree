import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';

const bstSearch: TreeAlgorithm = {
  meta: {
    id: 'bst-search',
    name: 'BST Search',
    category: 'bst',
    description: 'Searches for a target value by comparing at each node and going left or right. O(log n) on balanced trees.',
    complexity: {
      time: { best: 'O(1)', average: 'O(log n)', worst: 'O(n)' },
      space: 'O(1)',
    },
    stats: ['comparisons', 'depth'],
  },
  *run(tree: Tree, options = {}): Generator<TreeEvent> {
    const target = options.targetValue ?? 42;
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }

    let cur: number | null = tree.rootId;
    let comparisons = 0;
    let depth = 0;
    const path: number[] = [];

    while (cur !== null) {
      const node: import('../lib/tree').TreeNode = tree.nodes.get(cur)!;
      comparisons++;
      yield { type: 'highlight-node', nodeId: cur, role: 'current' };

      if (target === node.value) {
        path.push(cur);
        yield { type: 'compare', nodeId: cur, direction: 'equal' };
        yield { type: 'mark-found', nodeId: cur };
        yield { type: 'highlight-path', nodeIds: path };
        yield { type: 'mark-done' };
        return;
      } else if (target < node.value) {
        yield { type: 'compare', nodeId: cur, direction: 'left' };
        path.push(cur);
        yield { type: 'highlight-node', nodeId: cur, role: 'visited' };
        cur = node.leftId;
      } else {
        yield { type: 'compare', nodeId: cur, direction: 'right' };
        path.push(cur);
        yield { type: 'highlight-node', nodeId: cur, role: 'visited' };
        cur = node.rightId;
      }
      depth++;
    }

    // Not found
    yield { type: 'mark-done' };
  },
};

export default bstSearch;
