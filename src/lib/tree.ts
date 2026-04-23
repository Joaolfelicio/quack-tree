export interface TreeNode {
  id: number;
  value: number;
  x: number;
  y: number;
  leftId: number | null;
  rightId: number | null;
  parentId: number | null;
  height: number;
}

export type TreeType = 'bst' | 'avl' | 'heap';

export interface Tree {
  nodes: Map<number, TreeNode>;
  rootId: number | null;
  type: TreeType;
  nextId: number;
}

export function emptyTree(type: TreeType = 'bst'): Tree {
  return { nodes: new Map(), rootId: null, type, nextId: 0 };
}

export function cloneTree(t: Tree): Tree {
  return {
    nodes: new Map(Array.from(t.nodes.entries()).map(([k, v]) => [k, { ...v }])),
    rootId: t.rootId,
    type: t.type,
    nextId: t.nextId,
  };
}

export function treeToArray(t: Tree): TreeNode[] {
  return Array.from(t.nodes.values());
}

// --- Reingold-Tilford layout ---
// Simple two-pass approach: assign contour-based x, then y = depth * V_GAP
const H_GAP = 50;
const V_GAP = 70;

interface LayoutState {
  mod: Map<number, number>;
  prelim: Map<number, number>;
  shift: Map<number, number>;
  change: Map<number, number>;
  thread: Map<number, number | null>;
  ancestor: Map<number, number>;
}

function initLayout(ids: number[]): LayoutState {
  const mod: Map<number, number> = new Map();
  const prelim: Map<number, number> = new Map();
  const shift: Map<number, number> = new Map();
  const change: Map<number, number> = new Map();
  const thread: Map<number, number | null> = new Map();
  const ancestor: Map<number, number> = new Map();
  for (const id of ids) {
    mod.set(id, 0);
    prelim.set(id, 0);
    shift.set(id, 0);
    change.set(id, 0);
    thread.set(id, null);
    ancestor.set(id, id);
  }
  return { mod, prelim, shift, change, thread, ancestor };
}

function children(node: TreeNode): number[] {
  const ch: number[] = [];
  if (node.leftId !== null) ch.push(node.leftId);
  if (node.rightId !== null) ch.push(node.rightId);
  return ch;
}

// Simple recursive layout: for each node, position based on children
function assignX(ls: LayoutState, t: Tree, id: number): void {
  const node = t.nodes.get(id)!;
  const ch = children(node);

  for (const cid of ch) {
    assignX(ls, t, cid);
  }

  if (ch.length === 0) {
    ls.prelim.set(id, 0);
  } else if (ch.length === 1) {
    ls.prelim.set(id, ls.prelim.get(ch[0])! + (ls.mod.get(ch[0]) ?? 0));
  } else {
    const left = ch[0];
    const right = ch[ch.length - 1];
    const lx = ls.prelim.get(left)! + (ls.mod.get(left) ?? 0);
    const rx = ls.prelim.get(right)! + (ls.mod.get(right) ?? 0);
    ls.prelim.set(id, (lx + rx) / 2);

    // Separate subtrees
    separateSubtrees(ls, t, id);
  }
}

function getContourRight(ls: LayoutState, t: Tree, id: number, modsum: number, maxDepth: number, depth: number, result: Map<number, number>): void {
  const cur = (ls.prelim.get(id) ?? 0) + modsum;
  if (!result.has(depth) || cur > result.get(depth)!) result.set(depth, cur);
  if (depth < maxDepth) {
    const node = t.nodes.get(id)!;
    const ch = children(node);
    for (const cid of ch) {
      getContourRight(ls, t, cid, modsum + (ls.mod.get(id) ?? 0), maxDepth, depth + 1, result);
    }
  }
}

function getContourLeft(ls: LayoutState, t: Tree, id: number, modsum: number, maxDepth: number, depth: number, result: Map<number, number>): void {
  const cur = (ls.prelim.get(id) ?? 0) + modsum;
  if (!result.has(depth) || cur < result.get(depth)!) result.set(depth, cur);
  if (depth < maxDepth) {
    const node = t.nodes.get(id)!;
    const ch = children(node);
    for (const cid of ch) {
      getContourLeft(ls, t, cid, modsum + (ls.mod.get(id) ?? 0), maxDepth, depth + 1, result);
    }
  }
}

function separateSubtrees(ls: LayoutState, t: Tree, parentId: number): void {
  const node = t.nodes.get(parentId)!;
  const ch = children(node);
  if (ch.length < 2) return;

  for (let i = 1; i < ch.length; i++) {
    const leftChild = ch[i - 1];
    const rightChild = ch[i];

    const maxDepth = treeHeight(t, parentId);
    const rightContour: Map<number, number> = new Map();
    const leftContour: Map<number, number> = new Map();

    getContourRight(ls, t, leftChild, ls.mod.get(leftChild) ?? 0, maxDepth, 0, rightContour);
    getContourLeft(ls, t, rightChild, ls.mod.get(rightChild) ?? 0, maxDepth, 0, leftContour);

    let shiftNeeded = 0;
    for (const [d, lx] of leftContour) {
      if (rightContour.has(d)) {
        const gap = lx - rightContour.get(d)!;
        if (gap < H_GAP) shiftNeeded = Math.max(shiftNeeded, H_GAP - gap);
      }
    }

    if (shiftNeeded > 0) {
      ls.prelim.set(rightChild, (ls.prelim.get(rightChild) ?? 0) + shiftNeeded);
      ls.mod.set(rightChild, (ls.mod.get(rightChild) ?? 0) + shiftNeeded);
    }
  }

  // Re-center parent over children
  const lx = (ls.prelim.get(ch[0]) ?? 0) + (ls.mod.get(ch[0]) ?? 0);
  const rx = (ls.prelim.get(ch[ch.length - 1]) ?? 0) + (ls.mod.get(ch[ch.length - 1]) ?? 0);
  ls.prelim.set(parentId, (lx + rx) / 2);
}

function treeHeight(t: Tree, id: number): number {
  const node = t.nodes.get(id);
  if (!node) return 0;
  const ch = children(node);
  if (ch.length === 0) return 0;
  return 1 + Math.max(...ch.map(c => treeHeight(t, c)));
}

function applyMod(ls: LayoutState, t: Tree, id: number, modsum: number): void {
  const node = t.nodes.get(id)!;
  node.x = ((ls.prelim.get(id) ?? 0) + modsum) * 1;
  for (const cid of children(node)) {
    applyMod(ls, t, cid, modsum + (ls.mod.get(id) ?? 0));
  }
}

function assignDepth(t: Tree, id: number, depth: number): void {
  const node = t.nodes.get(id)!;
  node.y = depth * V_GAP;
  for (const cid of children(node)) {
    assignDepth(t, cid, depth + 1);
  }
}

export function computeLayout(t: Tree): void {
  if (t.rootId === null || t.nodes.size === 0) return;

  const ids = Array.from(t.nodes.keys());
  const ls = initLayout(ids);

  assignX(ls, t, t.rootId);
  applyMod(ls, t, t.rootId, 0);
  assignDepth(t, t.rootId, 0);

  // Normalize so min x = 0
  const allX = Array.from(t.nodes.values()).map(n => n.x);
  const minX = Math.min(...allX);
  for (const node of t.nodes.values()) {
    node.x -= minX;
  }
}

// --- BST operations (mutates tree, used in presets and algorithms) ---

export function bstInsertNode(t: Tree, value: number): TreeNode {
  const node: TreeNode = {
    id: t.nextId++,
    value,
    x: 0,
    y: 0,
    leftId: null,
    rightId: null,
    parentId: null,
    height: 1,
  };
  t.nodes.set(node.id, node);

  if (t.rootId === null) {
    t.rootId = node.id;
    computeLayout(t);
    return node;
  }

  let cur = t.nodes.get(t.rootId)!;
  while (true) {
    if (value <= cur.value) {
      if (cur.leftId === null) {
        cur.leftId = node.id;
        node.parentId = cur.id;
        break;
      }
      cur = t.nodes.get(cur.leftId)!;
    } else {
      if (cur.rightId === null) {
        cur.rightId = node.id;
        node.parentId = cur.id;
        break;
      }
      cur = t.nodes.get(cur.rightId)!;
    }
  }

  computeLayout(t);
  return node;
}

export function updateHeights(t: Tree, id: number | null): void {
  if (id === null) return;
  const node = t.nodes.get(id)!;
  const lh = node.leftId !== null ? (t.nodes.get(node.leftId)?.height ?? 0) : 0;
  const rh = node.rightId !== null ? (t.nodes.get(node.rightId)?.height ?? 0) : 0;
  node.height = 1 + Math.max(lh, rh);
  if (node.parentId !== null) updateHeights(t, node.parentId);
}

export function getBalanceFactor(t: Tree, id: number): number {
  const node = t.nodes.get(id)!;
  const lh = node.leftId !== null ? (t.nodes.get(node.leftId)?.height ?? 0) : 0;
  const rh = node.rightId !== null ? (t.nodes.get(node.rightId)?.height ?? 0) : 0;
  return lh - rh;
}

export function heapInsertNode(t: Tree, value: number): TreeNode {
  const id = t.nextId++;
  const node: TreeNode = { id, value, x: 0, y: 0, leftId: null, rightId: null, parentId: null, height: 1 };
  t.nodes.set(id, node);

  if (t.rootId === null) {
    t.rootId = id;
    computeLayout(t);
    return node;
  }

  // Find insertion point (level-order)
  const queue: number[] = [t.rootId];
  while (queue.length > 0) {
    const cur = t.nodes.get(queue.shift()!)!;
    if (cur.leftId === null) {
      cur.leftId = id;
      node.parentId = cur.id;
      break;
    }
    queue.push(cur.leftId);
    if (cur.rightId === null) {
      cur.rightId = id;
      node.parentId = cur.id;
      break;
    }
    queue.push(cur.rightId);
  }

  computeLayout(t);
  return node;
}

// Build tree from array (for presets)
export function fromArray(values: number[], type: TreeType = 'bst'): Tree {
  const t = emptyTree(type);
  for (const v of values) {
    if (type === 'heap') heapInsertNode(t, v);
    else bstInsertNode(t, v);
  }
  return t;
}
