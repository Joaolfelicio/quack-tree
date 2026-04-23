import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';
import { computeLayout } from '../lib/tree';

const heapInsert: TreeAlgorithm = {
  meta: {
    id: 'heap-insert',
    name: 'Heap Insert (Bubble-Up)',
    category: 'heap',
    description: 'Adds a value at the next free position, then bubbles it up by swapping with parent until min-heap property holds.',
    complexity: {
      time: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' },
      space: 'O(1)',
    },
    stats: ['comparisons', 'swaps'],
  },
  *run(tree: Tree, options = {}): Generator<TreeEvent> {
    const value = options.targetValue ?? 0;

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
    tree.nodes.set(newNode.id, newNode);

    if (tree.rootId === null) {
      tree.rootId = newNode.id;
      computeLayout(tree);
      yield { type: 'insert-node', node: { ...newNode }, parentId: null };
      yield { type: 'mark-done' };
      return;
    }

    // Level-order insertion
    const queue: number[] = [tree.rootId];
    let placed = false;
    while (queue.length > 0 && !placed) {
      const cur = tree.nodes.get(queue.shift()!)!;
      if (cur.leftId === null) {
        cur.leftId = newNode.id;
        newNode.parentId = cur.id;
        placed = true;
      } else {
        queue.push(cur.leftId);
        if (cur.rightId === null) {
          cur.rightId = newNode.id;
          newNode.parentId = cur.id;
          placed = true;
        } else {
          queue.push(cur.rightId);
        }
      }
    }

    computeLayout(tree);
    yield { type: 'insert-node', node: { ...newNode }, parentId: newNode.parentId };

    // Bubble up
    let cur: number | null = newNode.id;
    while (cur !== null) {
      const node: import('../lib/tree').TreeNode = tree.nodes.get(cur)!;
      if (node.parentId === null) break;
      const parent: import('../lib/tree').TreeNode = tree.nodes.get(node.parentId)!;
      yield { type: 'highlight-node', nodeId: cur, role: 'current' };
      yield { type: 'highlight-node', nodeId: parent.id, role: 'compare' };

      if (node.value < parent.value) {
        const oldA = node.value;
        const oldB = parent.value;
        node.value = oldB;
        parent.value = oldA;
        yield { type: 'swap-values', nodeIdA: cur, nodeIdB: parent.id, oldA, oldB };
        cur = parent.id;
      } else {
        break;
      }
    }

    yield { type: 'mark-done' };
  },
};

export default heapInsert;
