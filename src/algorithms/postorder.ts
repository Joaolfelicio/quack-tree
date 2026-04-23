import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';

const postorder: TreeAlgorithm = {
  meta: {
    id: 'postorder',
    name: 'Postorder Traversal',
    category: 'traversal',
    description: 'Visits nodes in left → right → root order. Useful for deletion or evaluating expression trees.',
    complexity: {
      time: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
      space: 'O(h)',
    },
    stats: ['visited'],
  },
  *run(tree: Tree): Generator<TreeEvent> {
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }

    function* traverse(id: number | null): Generator<TreeEvent> {
      if (id === null) return;
      const node = tree.nodes.get(id)!;
      yield { type: 'highlight-node', nodeId: id, role: 'current' };
      yield* traverse(node.leftId);
      yield* traverse(node.rightId);
      yield { type: 'visit-node', nodeId: id };
    }

    yield* traverse(tree.rootId);
    yield { type: 'mark-done' };
  },
};

export default postorder;
