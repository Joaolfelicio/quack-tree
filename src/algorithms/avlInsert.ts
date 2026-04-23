import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree, TreeNode } from '../lib/tree';
import { computeLayout } from '../lib/tree';

function height(tree: Tree, id: number | null): number {
  if (id === null) return 0;
  return tree.nodes.get(id)?.height ?? 0;
}

function updateHeight(tree: Tree, id: number): number {
  const node = tree.nodes.get(id)!;
  const h = 1 + Math.max(height(tree, node.leftId), height(tree, node.rightId));
  node.height = h;
  return h;
}

function balanceFactor(tree: Tree, id: number): number {
  const node = tree.nodes.get(id)!;
  return height(tree, node.leftId) - height(tree, node.rightId);
}

function rotateRight(tree: Tree, y: number): number {
  const yNode = tree.nodes.get(y)!;
  const x = yNode.leftId!;
  const xNode = tree.nodes.get(x)!;
  const T2 = xNode.rightId;

  // Rotate
  xNode.rightId = y;
  yNode.leftId = T2;

  // Update parents
  xNode.parentId = yNode.parentId;
  yNode.parentId = x;
  if (T2 !== null) tree.nodes.get(T2)!.parentId = y;

  // Update root pointer if needed
  if (yNode.parentId === x) {
    // yNode.parentId was updated above to x, fix to xNode.parentId before rotation
  }
  if (xNode.parentId === null) {
    tree.rootId = x;
  } else {
    const p = tree.nodes.get(xNode.parentId)!;
    if (p.leftId === y) p.leftId = x;
    else p.rightId = x;
  }

  updateHeight(tree, y);
  updateHeight(tree, x);
  return x;
}

function rotateLeft(tree: Tree, x: number): number {
  const xNode = tree.nodes.get(x)!;
  const y = xNode.rightId!;
  const yNode = tree.nodes.get(y)!;
  const T2 = yNode.leftId;

  yNode.leftId = x;
  xNode.rightId = T2;

  yNode.parentId = xNode.parentId;
  xNode.parentId = y;
  if (T2 !== null) tree.nodes.get(T2)!.parentId = x;

  if (yNode.parentId === null) {
    tree.rootId = y;
  } else {
    const p = tree.nodes.get(yNode.parentId)!;
    if (p.leftId === x) p.leftId = y;
    else p.rightId = y;
  }

  updateHeight(tree, x);
  updateHeight(tree, y);
  return y;
}

const avlInsert: TreeAlgorithm = {
  meta: {
    id: 'avl-insert',
    name: 'AVL Insert',
    category: 'avl',
    description: 'Inserts a node then rebalances via rotations to maintain |balance factor| ≤ 1 at every node.',
    complexity: {
      time: { best: 'O(log n)', average: 'O(log n)', worst: 'O(log n)' },
      space: 'O(log n)',
    },
    stats: ['comparisons', 'rotations'],
  },
  *run(tree: Tree, options = {}): Generator<TreeEvent> {
    const value = options.targetValue ?? 9;

    const newNode: TreeNode = {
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
      yield { type: 'insert-node', node: { ...newNode }, parentId: null };
      yield { type: 'mark-done' };
      return;
    }

    // Standard BST insert
    let cur: number = tree.rootId;
    while (true) {
      const node = tree.nodes.get(cur)!;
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

    // Walk up and rebalance
    let z: number | null = newNode.parentId;
    while (z !== null) {
      const oldH = tree.nodes.get(z)!.height;
      const newH = updateHeight(tree, z);
      if (newH !== oldH) {
        yield { type: 'update-height', nodeId: z, newHeight: newH, oldHeight: oldH };
      }

      const bf = balanceFactor(tree, z);
      const zNode: import('../lib/tree').TreeNode = tree.nodes.get(z)!;

      if (bf > 1) {
        const lChild = zNode.leftId!;
        if (balanceFactor(tree, lChild) >= 0) {
          // LL case
          yield { type: 'highlight-node', nodeId: z, role: 'rotating' };
          yield { type: 'highlight-node', nodeId: lChild, role: 'rotating' };
          yield { type: 'rotate-right', pivotId: z };
          const newRoot = rotateRight(tree, z);
          computeLayout(tree);
          z = tree.nodes.get(newRoot)!.parentId;
        } else {
          // LR case
          yield { type: 'highlight-node', nodeId: lChild, role: 'rotating' };
          yield { type: 'rotate-left', pivotId: lChild };
          rotateLeft(tree, lChild);
          computeLayout(tree);
          yield { type: 'highlight-node', nodeId: z, role: 'rotating' };
          yield { type: 'rotate-right', pivotId: z };
          const newRoot = rotateRight(tree, z);
          computeLayout(tree);
          z = tree.nodes.get(newRoot)!.parentId;
        }
      } else if (bf < -1) {
        const rChild = zNode.rightId!;
        if (balanceFactor(tree, rChild) <= 0) {
          // RR case
          yield { type: 'highlight-node', nodeId: z, role: 'rotating' };
          yield { type: 'highlight-node', nodeId: rChild, role: 'rotating' };
          yield { type: 'rotate-left', pivotId: z };
          const newRoot = rotateLeft(tree, z);
          computeLayout(tree);
          z = tree.nodes.get(newRoot)!.parentId;
        } else {
          // RL case
          yield { type: 'highlight-node', nodeId: rChild, role: 'rotating' };
          yield { type: 'rotate-right', pivotId: rChild };
          rotateRight(tree, rChild);
          computeLayout(tree);
          yield { type: 'highlight-node', nodeId: z, role: 'rotating' };
          yield { type: 'rotate-left', pivotId: z };
          const newRoot = rotateLeft(tree, z);
          computeLayout(tree);
          z = tree.nodes.get(newRoot)!.parentId;
        }
      } else {
        z = zNode.parentId;
      }
    }

    yield { type: 'mark-done' };
  },
};

export default avlInsert;
