import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';
import { computeLayout } from '../lib/tree';

function findLastNode(tree: Tree): number | null {
  if (tree.rootId === null) return null;
  const queue: number[] = [tree.rootId];
  let last = tree.rootId;
  while (queue.length > 0) {
    last = queue.shift()!;
    const n = tree.nodes.get(last)!;
    if (n.leftId !== null) queue.push(n.leftId);
    if (n.rightId !== null) queue.push(n.rightId);
  }
  return last;
}

const heapExtract: TreeAlgorithm = {
  meta: {
    id: 'heap-extract',
    name: 'Heap Extract-Min',
    category: 'heap',
    description: 'Removes the minimum (root), replaces it with the last node, then heapifies down by swapping with the smaller child.',
    complexity: {
      time: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' },
      space: 'O(1)',
    },
    stats: ['comparisons', 'swaps'],
  },
  *run(tree: Tree): Generator<TreeEvent> {
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }

    const rootId = tree.rootId;
    const root = tree.nodes.get(rootId)!;

    yield { type: 'highlight-node', nodeId: rootId, role: 'deleted' };

    if (tree.nodes.size === 1) {
      tree.nodes.delete(rootId);
      tree.rootId = null;
      yield { type: 'delete-node', nodeId: rootId, replacedBy: null };
      yield { type: 'mark-done' };
      return;
    }

    // Find last node and swap with root
    const lastId = findLastNode(tree)!;
    const last = tree.nodes.get(lastId)!;

    yield { type: 'highlight-node', nodeId: lastId, role: 'path' };

    const oldRoot = root.value;
    const oldLast = last.value;
    root.value = oldLast;
    last.value = oldRoot;
    yield { type: 'swap-values', nodeIdA: rootId, nodeIdB: lastId, oldA: oldRoot, oldB: oldLast };

    // Remove last node
    const lastParent = last.parentId !== null ? tree.nodes.get(last.parentId) : null;
    if (lastParent) {
      if (lastParent.leftId === lastId) lastParent.leftId = null;
      else lastParent.rightId = null;
    }
    tree.nodes.delete(lastId);
    computeLayout(tree);
    yield { type: 'delete-node', nodeId: lastId, replacedBy: null };

    // Heapify down from root
    let cur: number | null = rootId;
    while (cur !== null) {
      const node = tree.nodes.get(cur)!;
      let smallest: number = cur;
      const left = node.leftId;
      const right = node.rightId;

      if (left !== null) {
        yield { type: 'highlight-node', nodeId: left, role: 'compare' };
        if (tree.nodes.get(left)!.value < tree.nodes.get(smallest)!.value) smallest = left;
      }
      if (right !== null) {
        yield { type: 'highlight-node', nodeId: right, role: 'compare' };
        if (tree.nodes.get(right)!.value < tree.nodes.get(smallest)!.value) smallest = right;
      }

      if (smallest !== cur) {
        const a = tree.nodes.get(cur)!;
        const b = tree.nodes.get(smallest)!;
        const oldA = a.value;
        const oldB = b.value;
        a.value = oldB;
        b.value = oldA;
        yield { type: 'swap-values', nodeIdA: cur, nodeIdB: smallest, oldA, oldB };
        cur = smallest;
      } else {
        break;
      }
    }

    yield { type: 'mark-done' };
  },
};

export default heapExtract;
