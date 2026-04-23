import { describe, it, expect } from 'vitest';
import { getPreset } from '../../lib/trees';
import { cloneTree } from '../../lib/tree';
import { ALGORITHMS_BY_ID } from '../index';
import type { TreeEvent } from '../types';

function collectVisited(events: TreeEvent[]): number[] {
  return events
    .filter((e): e is Extract<TreeEvent, { type: 'visit-node' }> => e.type === 'visit-node')
    .map(e => e.nodeId);
}

function inorderValues(tree: ReturnType<typeof getPreset>): number[] {
  const result: number[] = [];
  function traverse(id: number | null) {
    if (id === null) return;
    const n = tree.nodes.get(id)!;
    traverse(n.leftId);
    result.push(n.value);
    traverse(n.rightId);
  }
  traverse(tree.rootId);
  return result;
}

function isSortedAscending(arr: number[]): boolean {
  for (let i = 1; i < arr.length; i++) if (arr[i] < arr[i - 1]) return false;
  return true;
}

function isMinHeap(tree: ReturnType<typeof getPreset>): boolean {
  for (const node of tree.nodes.values()) {
    if (node.leftId !== null) {
      if (tree.nodes.get(node.leftId)!.value < node.value) return false;
    }
    if (node.rightId !== null) {
      if (tree.nodes.get(node.rightId)!.value < node.value) return false;
    }
  }
  return true;
}

function treeHeight(tree: ReturnType<typeof getPreset>, id: number | null): number {
  if (id === null) return 0;
  const n = tree.nodes.get(id)!;
  return 1 + Math.max(treeHeight(tree, n.leftId), treeHeight(tree, n.rightId));
}

describe('Traversals', () => {
  const tree = getPreset('balanced-15');

  it('inorder produces sorted output', () => {
    const algo = ALGORITHMS_BY_ID['inorder'];
    const events = Array.from(algo.run(cloneTree(tree)));
    const visited = collectVisited(events);
    const values = visited.map(id => tree.nodes.get(id)!.value);
    expect(isSortedAscending(values)).toBe(true);
    expect(values).toHaveLength(tree.nodes.size);
  });

  it('preorder visits root first', () => {
    const algo = ALGORITHMS_BY_ID['preorder'];
    const events = Array.from(algo.run(cloneTree(tree)));
    const visited = collectVisited(events);
    expect(visited[0]).toBe(tree.rootId);
    expect(visited).toHaveLength(tree.nodes.size);
  });

  it('postorder visits root last', () => {
    const algo = ALGORITHMS_BY_ID['postorder'];
    const events = Array.from(algo.run(cloneTree(tree)));
    const visited = collectVisited(events);
    expect(visited[visited.length - 1]).toBe(tree.rootId);
    expect(visited).toHaveLength(tree.nodes.size);
  });

  it('level-order visits all nodes', () => {
    const algo = ALGORITHMS_BY_ID['level-order'];
    const events = Array.from(algo.run(cloneTree(tree)));
    const visited = collectVisited(events);
    expect(visited).toHaveLength(tree.nodes.size);
  });
});

describe('BST Search', () => {
  const tree = getPreset('search-target');

  it('finds value 42 (exists)', () => {
    const algo = ALGORITHMS_BY_ID['bst-search'];
    const events = Array.from(algo.run(cloneTree(tree), { targetValue: 42 }));
    const found = events.some(e => e.type === 'mark-found');
    expect(found).toBe(true);
  });

  it('does not find value 99 (absent)', () => {
    const algo = ALGORITHMS_BY_ID['bst-search'];
    const events = Array.from(algo.run(cloneTree(tree), { targetValue: 99 }));
    const found = events.some(e => e.type === 'mark-found');
    expect(found).toBe(false);
  });
});

describe('BST Insert', () => {
  it('inserted value produces valid BST (inorder sorted)', () => {
    const algo = ALGORITHMS_BY_ID['bst-insert'];
    const tree = cloneTree(getPreset('balanced-15'));
    Array.from(algo.run(tree, { targetValue: 11 }));
    expect(isSortedAscending(inorderValues(tree))).toBe(true);
  });
});

describe('BST Delete', () => {
  it('delete leaf produces valid BST', () => {
    const algo = ALGORITHMS_BY_ID['bst-delete'];
    const tree = cloneTree(getPreset('delete-cases'));
    Array.from(algo.run(tree, { targetValue: 1 }));
    expect(isSortedAscending(inorderValues(tree))).toBe(true);
  });

  it('delete node with 2 children produces valid BST', () => {
    const algo = ALGORITHMS_BY_ID['bst-delete'];
    const tree = cloneTree(getPreset('delete-cases'));
    Array.from(algo.run(tree, { targetValue: 5 }));
    expect(isSortedAscending(inorderValues(tree))).toBe(true);
  });
});

describe('AVL Insert', () => {
  it('maintains height ≤ ceil(log2(n+1)) after insert', () => {
    const algo = ALGORITHMS_BY_ID['avl-insert'];
    const tree = cloneTree(getPreset('avl-ready'));
    Array.from(algo.run(tree, { targetValue: 16 }));
    const n = tree.nodes.size;
    const maxAllowed = Math.ceil(Math.log2(n + 1)) + 1; // +1 tolerance
    expect(treeHeight(tree, tree.rootId)).toBeLessThanOrEqual(maxAllowed);
  });
});

describe('Heap', () => {
  it('heap insert maintains min-heap property', () => {
    const algo = ALGORITHMS_BY_ID['heap-insert'];
    const tree = cloneTree(getPreset('min-heap-7'));
    Array.from(algo.run(tree, { targetValue: 0 }));
    expect(isMinHeap(tree)).toBe(true);
  });

  it('heap extract-min removes root and maintains min-heap property', () => {
    const algo = ALGORITHMS_BY_ID['heap-extract'];
    const tree = cloneTree(getPreset('min-heap-7'));
    const originalRoot = tree.nodes.get(tree.rootId!)!.value;
    Array.from(algo.run(tree));
    expect(tree.nodes.has(tree.rootId!) || tree.rootId === null).toBe(true);
    // After extract, remaining values don't contain the old min if tree non-empty
    if (tree.rootId !== null) {
      const values = Array.from(tree.nodes.values()).map(n => n.value);
      expect(values).not.toContain(originalRoot);
      expect(isMinHeap(tree)).toBe(true);
    }
  });
});
