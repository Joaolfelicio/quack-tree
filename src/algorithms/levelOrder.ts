import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';

const levelOrder: TreeAlgorithm = {
  meta: {
    id: 'level-order',
    name: 'Level-Order (BFS)',
    category: 'traversal',
    description: 'Visits nodes level by level using a queue. Also called Breadth-First Search on trees.',
    complexity: {
      time: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
      space: 'O(w)',
    },
    stats: ['visited', 'levels'],
  },
  *run(tree: Tree): Generator<TreeEvent> {
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }
    const queue: number[] = [tree.rootId];
    let levels = 0;

    while (queue.length > 0) {
      const levelSize = queue.length;
      levels++;
      for (let i = 0; i < levelSize; i++) {
        const id = queue.shift()!;
        const node = tree.nodes.get(id)!;
        yield { type: 'highlight-node', nodeId: id, role: 'current' };
        yield { type: 'visit-node', nodeId: id };
        if (node.leftId !== null) queue.push(node.leftId);
        if (node.rightId !== null) queue.push(node.rightId);
      }
    }

    yield { type: 'mark-done' };
  },
};

export default levelOrder;
