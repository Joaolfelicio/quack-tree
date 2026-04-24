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

// Layout: depth for y, x via classic tidy-tree first-pass (in-order leaf numbering then parent midpoint)
const H_GAP = 50;
const V_GAP = 70;

function childrenOf(node: TreeNode): number[] {
  const ch: number[] = [];
  if (node.leftId !== null) ch.push(node.leftId);
  if (node.rightId !== null) ch.push(node.rightId);
  return ch;
}

// Walker-like two-pass with simple contour separation
function computeInitialX(t: Tree, id: number, prelim: Map<number, number>, mod: Map<number, number>): void {
  const node = t.nodes.get(id)!;
  const ch = childrenOf(node);
  for (const c of ch) computeInitialX(t, c, prelim, mod);

  if (ch.length === 0) {
    prelim.set(id, 0);
    mod.set(id, 0);
    return;
  }
  if (ch.length === 1) {
    prelim.set(id, prelim.get(ch[0])!);
    mod.set(id, 0);
    return;
  }
  // Two children: place left subtree at offset 0, right subtree with gap so contours don't collide
  const left = ch[0], right = ch[1];
  // Get contour extents relative to each subtree's root
  const leftRight = rightContour(t, left, prelim, mod);   // max x at each depth of left subtree
  const rightLeft = leftContour(t, right, prelim, mod);   // min x at each depth of right subtree

  let shift = 0;
  const minDepth = Math.min(leftRight.length, rightLeft.length);
  for (let d = 0; d < minDepth; d++) {
    const gap = rightLeft[d] - leftRight[d];
    const needed = H_GAP - gap;
    if (needed > shift) shift = needed;
  }
  // Shift right subtree
  prelim.set(right, prelim.get(right)! + shift);
  mod.set(right, (mod.get(right) ?? 0) + shift);

  // Parent prelim = midpoint of children prelim
  const mid = (prelim.get(left)! + prelim.get(right)!) / 2;
  prelim.set(id, mid);
  mod.set(id, 0);
}

function rightContour(t: Tree, id: number, prelim: Map<number, number>, mod: Map<number, number>): number[] {
  const contour: number[] = [];
  function walk(nid: number, depth: number, modSum: number): void {
    const absX = prelim.get(nid)! + modSum;
    if (contour.length <= depth) contour.push(absX);
    else contour[depth] = Math.max(contour[depth], absX);
    const n = t.nodes.get(nid)!;
    for (const c of childrenOf(n)) walk(c, depth + 1, modSum + (mod.get(nid) ?? 0));
  }
  walk(id, 0, 0);
  return contour;
}

function leftContour(t: Tree, id: number, prelim: Map<number, number>, mod: Map<number, number>): number[] {
  const contour: number[] = [];
  function walk(nid: number, depth: number, modSum: number): void {
    const absX = prelim.get(nid)! + modSum;
    if (contour.length <= depth) contour.push(absX);
    else contour[depth] = Math.min(contour[depth], absX);
    const n = t.nodes.get(nid)!;
    for (const c of childrenOf(n)) walk(c, depth + 1, modSum + (mod.get(nid) ?? 0));
  }
  walk(id, 0, 0);
  return contour;
}

function applyFinalX(t: Tree, id: number, modSum: number, prelim: Map<number, number>, mod: Map<number, number>, depth: number): void {
  const node = t.nodes.get(id)!;
  node.x = prelim.get(id)! + modSum;
  node.y = depth * V_GAP;
  for (const c of childrenOf(node)) {
    applyFinalX(t, c, modSum + (mod.get(id) ?? 0), prelim, mod, depth + 1);
  }
}

export function computeLayout(t: Tree): void {
  if (t.rootId === null || t.nodes.size === 0) return;
  const prelim = new Map<number, number>();
  const mod = new Map<number, number>();
  computeInitialX(t, t.rootId, prelim, mod);
  applyFinalX(t, t.rootId, 0, prelim, mod, 0);

  // Normalize x so min = 0
  const allX = Array.from(t.nodes.values()).map(n => n.x);
  const minX = Math.min(...allX);
  for (const node of t.nodes.values()) node.x -= minX;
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
