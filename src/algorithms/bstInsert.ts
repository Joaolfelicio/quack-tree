import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';
import { computeLayout } from '../lib/tree';

const bstInsert: TreeAlgorithm = {
  meta: {
    id: 'bst-insert',
    name: 'BST Insert',
    category: 'bst',
    description: 'Inserts a new value by finding the correct leaf position via comparisons. O(log n) on balanced trees.',
    complexity: {
      time: { best: 'O(log n)', average: 'O(log n)', worst: 'O(n)' },
      space: 'O(1)',
    },
    stats: ['comparisons', 'depth'],
  },
  *run(tree: Tree, options = {}): Generator<TreeEvent> {
    const value = options.targetValue ?? 42;
    let comparisons = 0;

    const newNode: import('../lib/tree').TreeNode = {
      id: tree.nextId++,
      value,
      x: 0,
      y: 0,
      leftId: null,
      rightId: null,
      parentId: null,
      height: 1,
    };

    if (tree.rootId === null) {
      tree.nodes.set(newNode.id, newNode);
      tree.rootId = newNode.id;
      computeLayout(tree);
      yield { type: 'insert-node', node: newNode, parentId: null };
      yield { type: 'mark-done' };
      return;
    }

    let cur: number = tree.rootId;
    while (true) {
      const node = tree.nodes.get(cur)!;
      comparisons++;
      yield { type: 'highlight-node', nodeId: cur, role: 'current' };

      if (value <= node.value) {
        yield { type: 'compare', nodeId: cur, direction: 'left' };
        yield { type: 'highlight-node', nodeId: cur, role: 'compare' };
        if (node.leftId === null) {
          node.leftId = newNode.id;
          newNode.parentId = cur;
          tree.nodes.set(newNode.id, newNode);
          computeLayout(tree);
          yield { type: 'insert-node', node: { ...newNode }, parentId: cur };
          break;
        }
        cur = node.leftId;
      } else {
        yield { type: 'compare', nodeId: cur, direction: 'right' };
        yield { type: 'highlight-node', nodeId: cur, role: 'compare' };
        if (node.rightId === null) {
          node.rightId = newNode.id;
          newNode.parentId = cur;
          tree.nodes.set(newNode.id, newNode);
          computeLayout(tree);
          yield { type: 'insert-node', node: { ...newNode }, parentId: cur };
          break;
        }
        cur = node.rightId;
      }
    }

    yield { type: 'mark-done' };
  },
};

export default bstInsert;
