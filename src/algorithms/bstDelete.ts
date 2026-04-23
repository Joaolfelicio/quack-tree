import type { TreeAlgorithm, TreeEvent } from './types';
import type { Tree } from '../lib/tree';
import { computeLayout } from '../lib/tree';

function inorderSuccessor(tree: Tree, id: number): number | null {
  const node = tree.nodes.get(id)!;
  if (node.rightId === null) return null;
  let cur = node.rightId;
  while (true) {
    const n = tree.nodes.get(cur)!;
    if (n.leftId === null) return cur;
    cur = n.leftId;
  }
}

const bstDelete: TreeAlgorithm = {
  meta: {
    id: 'bst-delete',
    name: 'BST Delete',
    category: 'bst',
    description: 'Removes a value covering all 3 cases: leaf, one-child, two-children (inorder successor).',
    complexity: {
      time: { best: 'O(log n)', average: 'O(log n)', worst: 'O(n)' },
      space: 'O(1)',
    },
    stats: ['comparisons', 'case'],
  },
  *run(tree: Tree, options = {}): Generator<TreeEvent> {
    const target = options.targetValue ?? 3;
    if (tree.rootId === null) { yield { type: 'mark-done' }; return; }

    // Search
    let cur: number | null = tree.rootId;
    while (cur !== null) {
      const node: import('../lib/tree').TreeNode = tree.nodes.get(cur)!;
      yield { type: 'highlight-node', nodeId: cur, role: 'current' };

      if (target === node.value) {
        yield { type: 'compare', nodeId: cur, direction: 'equal' };
        break;
      } else if (target < node.value) {
        yield { type: 'compare', nodeId: cur, direction: 'left' };
        yield { type: 'highlight-node', nodeId: cur, role: 'visited' };
        cur = node.leftId;
      } else {
        yield { type: 'compare', nodeId: cur, direction: 'right' };
        yield { type: 'highlight-node', nodeId: cur, role: 'visited' };
        cur = node.rightId;
      }
    }

    if (cur === null) {
      yield { type: 'mark-done' };
      return;
    }

    const node = tree.nodes.get(cur)!;
    const parent = node.parentId !== null ? tree.nodes.get(node.parentId) : null;

    function replaceChild(parentNode: typeof parent, oldId: number, newId: number | null) {
      if (!parentNode) {
        tree.rootId = newId;
      } else if (parentNode.leftId === oldId) {
        parentNode.leftId = newId;
      } else {
        parentNode.rightId = newId;
      }
      if (newId !== null) {
        const n = tree.nodes.get(newId)!;
        n.parentId = parentNode ? parentNode.id : null;
      }
    }

    if (node.leftId === null && node.rightId === null) {
      // Case 1: leaf
      yield { type: 'highlight-node', nodeId: cur, role: 'deleted' };
      replaceChild(parent, cur, null);
      tree.nodes.delete(cur);
      computeLayout(tree);
      yield { type: 'delete-node', nodeId: cur, replacedBy: null };
    } else if (node.leftId === null || node.rightId === null) {
      // Case 2: one child
      const child = node.leftId ?? node.rightId!;
      yield { type: 'highlight-node', nodeId: cur, role: 'deleted' };
      yield { type: 'highlight-node', nodeId: child, role: 'inserted' };
      replaceChild(parent, cur, child);
      tree.nodes.delete(cur);
      computeLayout(tree);
      yield { type: 'delete-node', nodeId: cur, replacedBy: child };
    } else {
      // Case 3: two children — find inorder successor
      const succId = inorderSuccessor(tree, cur)!;
      const succ = tree.nodes.get(succId)!;
      yield { type: 'highlight-node', nodeId: succId, role: 'path' };
      const oldA = node.value;
      const oldB = succ.value;
      node.value = succ.value;
      yield { type: 'swap-values', nodeIdA: cur, nodeIdB: succId, oldA, oldB };

      // Now delete the successor (it has at most one right child)
      const succParent = succ.parentId !== null ? tree.nodes.get(succ.parentId) : null;
      const succChild = succ.rightId;
      yield { type: 'highlight-node', nodeId: succId, role: 'deleted' };
      replaceChild(succParent, succId, succChild);
      tree.nodes.delete(succId);
      computeLayout(tree);
      yield { type: 'delete-node', nodeId: succId, replacedBy: succChild };
    }

    yield { type: 'mark-done' };
  },
};

export default bstDelete;
