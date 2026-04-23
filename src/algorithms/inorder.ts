import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';

const inorder: TreeAlgorithm = {
  meta: {
    id: 'inorder',
    name: 'Inorder Traversal',
    category: 'traversal',
    description: 'Visits nodes in left → root → right order. Produces sorted output for a valid BST.',
    complexity: {
      time: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
      space: 'O(h)',
    },
    stats: ['visited', 'comparisons'],
  },
  *run(tree: Tree): Generator<TreeEvent> {
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }
    let visited = 0;

    function* traverse(id: number | null): Generator<TreeEvent> {
      if (id === null) return;
      const node = tree.nodes.get(id)!;
      yield { type: 'highlight-node', nodeId: id, role: 'current' };
      yield* traverse(node.leftId);
      yield { type: 'visit-node', nodeId: id };
      visited++;
      yield* traverse(node.rightId);
    }

    yield* traverse(tree.rootId);
    yield { type: 'mark-done' };
  },
};

export default inorder;
