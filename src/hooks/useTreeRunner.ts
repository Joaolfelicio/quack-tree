import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { ALGORITHMS_BY_ID } from '../algorithms';
import type { TreeEvent, NodeRole } from '../algorithms/types';
import type { Tree } from '../lib/tree';
import { cloneTree } from '../lib/tree';
import { getPreset, generateRandomBST, type PresetId } from '../lib/trees';
import { drip, quack, splash } from '../lib/sound';
import { useAnimationFrame } from './useAnimationFrame';

export type RunnerStatus = 'idle' | 'playing' | 'paused' | 'done';

export interface TreeVisualState {
  nodeRoles: Record<number, NodeRole>;
  nodeValues: Record<number, number>;
  highlightedPath: number[];
  currentNodeId: number | null;
}

export interface RunnerStats {
  [key: string]: number;
  elapsedMs: number;
}

interface StateSnapshot {
  stepIndex: number;
  visual: TreeVisualState;
  stats: RunnerStats;
  tree: Tree;
}

const MAX_SNAPSHOTS = 500;
const MAX_EVENTS = 20_000;

export type TreeSource =
  | { type: 'preset'; id: PresetId }
  | { type: 'random'; nodeCount: number; seed: number };

export interface RunnerState {
  algorithmId: string;
  treeSource: TreeSource;
  baseTree: Tree;
  events: TreeEvent[];
  snapshots: StateSnapshot[];
  stepIndex: number;
  visual: TreeVisualState;
  tree: Tree;
  status: RunnerStatus;
  stats: RunnerStats;
  speed: number;
  targetValue: number;
  tooManyEvents: boolean;
}

type Action =
  | { type: 'set-algorithm'; algorithmId: string }
  | { type: 'set-tree-source'; source: TreeSource }
  | { type: 'set-speed'; speed: number }
  | { type: 'set-target-value'; value: number }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'reset' }
  | { type: 'step-forward' }
  | { type: 'step-back' }
  | { type: 'jump-to'; index: number }
  | { type: 'advance'; steps: number; dtMs: number };

export function emptyVisual(): TreeVisualState {
  return { nodeRoles: {}, nodeValues: {}, highlightedPath: [], currentNodeId: null };
}

function cloneVisual(v: TreeVisualState): TreeVisualState {
  return {
    nodeRoles: { ...v.nodeRoles },
    nodeValues: { ...v.nodeValues },
    highlightedPath: [...v.highlightedPath],
    currentNodeId: v.currentNodeId,
  };
}

function initVisualFromTree(tree: Tree): TreeVisualState {
  const nodeValues: Record<number, number> = {};
  for (const [id, node] of tree.nodes) nodeValues[id] = node.value;
  return { nodeRoles: {}, nodeValues, highlightedPath: [], currentNodeId: null };
}

export function applyEventForward(visual: TreeVisualState, stats: RunnerStats, event: TreeEvent, tree: Tree): void {
  switch (event.type) {
    case 'visit-node':
      visual.nodeRoles[event.nodeId] = 'visited';
      visual.currentNodeId = event.nodeId;
      stats.visited = (stats.visited ?? 0) + 1;
      break;
    case 'compare':
      visual.nodeRoles[event.nodeId] = 'compare';
      visual.currentNodeId = event.nodeId;
      stats.comparisons = (stats.comparisons ?? 0) + 1;
      break;
    case 'insert-node': {
      const n = event.node;
      tree.nodes.set(n.id, { ...n });
      if (event.parentId === null) tree.rootId = n.id;
      visual.nodeRoles[n.id] = 'inserted';
      visual.nodeValues[n.id] = n.value;
      visual.currentNodeId = n.id;
      stats.inserted = (stats.inserted ?? 0) + 1;
      break;
    }
    case 'delete-node':
      visual.nodeRoles[event.nodeId] = 'deleted';
      stats.deleted = (stats.deleted ?? 0) + 1;
      break;
    case 'swap-values':
      visual.nodeValues[event.nodeIdA] = event.oldB;
      visual.nodeValues[event.nodeIdB] = event.oldA;
      visual.currentNodeId = event.nodeIdA;
      stats.swaps = (stats.swaps ?? 0) + 1;
      break;
    case 'rotate-left':
    case 'rotate-right':
      visual.currentNodeId = event.pivotId;
      stats.rotations = (stats.rotations ?? 0) + 1;
      break;
    case 'update-height':
      break;
    case 'highlight-node':
      visual.nodeRoles[event.nodeId] = event.role;
      if (event.role === 'current' || event.role === 'compare') {
        visual.currentNodeId = event.nodeId;
      }
      break;
    case 'highlight-path':
      visual.highlightedPath = event.nodeIds;
      for (const id of event.nodeIds) visual.nodeRoles[id] = 'path';
      break;
    case 'mark-found':
      visual.nodeRoles[event.nodeId] = 'found';
      visual.currentNodeId = event.nodeId;
      break;
    case 'mark-done':
      break;
  }
}

function buildSnapshots(events: TreeEvent[], baseTree: Tree): { initial: TreeVisualState; snapshots: StateSnapshot[] } {
  const tree = cloneTree(baseTree);
  const visual = initVisualFromTree(tree);
  const stats: RunnerStats = { elapsedMs: 0 };
  const snapshots: StateSnapshot[] = [];
  const interval = Math.max(1, Math.ceil(events.length / MAX_SNAPSHOTS));

  snapshots.push({ stepIndex: 0, visual: cloneVisual(visual), stats: { ...stats }, tree: cloneTree(tree) });

  for (let k = 0; k < events.length; k++) {
    applyEventForward(visual, stats, events[k], tree);
    if ((k + 1) % interval === 0) {
      snapshots.push({ stepIndex: k + 1, visual: cloneVisual(visual), stats: { ...stats }, tree: cloneTree(tree) });
    }
  }

  return { initial: initVisualFromTree(baseTree), snapshots };
}

function getTree(source: TreeSource): Tree {
  if (source.type === 'preset') return getPreset(source.id);
  return generateRandomBST(source.nodeCount, source.seed);
}

function rebuild(state: RunnerState, baseTree: Tree, algorithmId: string, targetValue: number): RunnerState {
  const algo = ALGORITHMS_BY_ID[algorithmId];
  if (!algo) return state;

  const workTree = cloneTree(baseTree);
  const rawEvents = Array.from(algo.run(workTree, { targetValue }));
  const tooManyEvents = rawEvents.length > MAX_EVENTS;
  const events = tooManyEvents ? [] : rawEvents;

  const { initial, snapshots } = buildSnapshots(events, baseTree);

  return {
    ...state,
    algorithmId,
    baseTree,
    events,
    snapshots,
    stepIndex: 0,
    visual: initial,
    tree: cloneTree(baseTree),
    status: 'idle',
    stats: { elapsedMs: 0 },
    targetValue,
    tooManyEvents,
  };
}

export function recomputeToIndex(
  state: Pick<RunnerState, 'events' | 'snapshots' | 'baseTree'>,
  targetIndex: number,
): { visual: TreeVisualState; stats: RunnerStats; tree: Tree } {
  let lo = 0, hi = state.snapshots.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (state.snapshots[mid].stepIndex <= targetIndex) lo = mid; else hi = mid - 1;
  }
  const snap = state.snapshots[lo];
  const visual = cloneVisual(snap.visual);
  const stats: RunnerStats = { ...snap.stats };
  const tree = cloneTree(snap.tree);

  for (let k = snap.stepIndex; k < targetIndex; k++) {
    applyEventForward(visual, stats, state.events[k], tree);
  }
  return { visual, stats, tree };
}

function reducer(state: RunnerState, action: Action): RunnerState {
  switch (action.type) {
    case 'set-algorithm':
      return rebuild(state, state.baseTree, action.algorithmId, state.targetValue);
    case 'set-tree-source': {
      const baseTree = getTree(action.source);
      return rebuild({ ...state, treeSource: action.source }, baseTree, state.algorithmId, state.targetValue);
    }
    case 'set-target-value':
      return rebuild(state, state.baseTree, state.algorithmId, action.value);
    case 'set-speed':
      return { ...state, speed: action.speed };
    case 'play':
      if (state.stepIndex >= state.events.length) return state;
      return { ...state, status: 'playing' };
    case 'pause':
      return state.status === 'playing' ? { ...state, status: 'paused' } : state;
    case 'reset':
      return rebuild(state, state.baseTree, state.algorithmId, state.targetValue);
    case 'step-forward': {
      if (state.stepIndex >= state.events.length) return state;
      const ev = state.events[state.stepIndex];
      const visual = cloneVisual(state.visual);
      const stats = { ...state.stats };
      const tree = cloneTree(state.tree);
      applyEventForward(visual, stats, ev, tree);
      const stepIndex = state.stepIndex + 1;
      const done = stepIndex >= state.events.length;
      return { ...state, visual, stats, tree, stepIndex, status: done ? 'done' : state.status === 'playing' ? 'playing' : 'paused' };
    }
    case 'step-back': {
      if (state.stepIndex <= 0) return state;
      const targetIndex = state.stepIndex - 1;
      const { visual, stats, tree } = recomputeToIndex(state, targetIndex);
      return { ...state, visual, stats: { ...stats, elapsedMs: state.stats.elapsedMs }, tree, stepIndex: targetIndex, status: 'paused' };
    }
    case 'jump-to': {
      const targetIndex = Math.max(0, Math.min(state.events.length, action.index));
      if (targetIndex === state.stepIndex) return state;
      const { visual, stats, tree } = recomputeToIndex(state, targetIndex);
      const done = targetIndex >= state.events.length;
      return { ...state, visual, stats: { ...stats, elapsedMs: state.stats.elapsedMs }, tree, stepIndex: targetIndex, status: done ? 'done' : 'paused' };
    }
    case 'advance': {
      if (state.status !== 'playing') return state;
      if (state.stepIndex >= state.events.length) return { ...state, status: 'done' };
      const visual = cloneVisual(state.visual);
      const stats = { ...state.stats };
      const tree = cloneTree(state.tree);
      const max = Math.min(action.steps, state.events.length - state.stepIndex);
      for (let i = 0; i < max; i++) {
        applyEventForward(visual, stats, state.events[state.stepIndex + i], tree);
      }
      const stepIndex = state.stepIndex + max;
      const done = stepIndex >= state.events.length;
      return { ...state, visual, stats: { ...stats, elapsedMs: stats.elapsedMs + action.dtMs }, tree, stepIndex, status: done ? 'done' : 'playing' };
    }
  }
}

export interface UseTreeRunnerArgs {
  initialAlgorithmId: string;
  initialTreeSource: TreeSource;
  initialSpeed: number;
  initialTargetValue: number;
  soundEnabled: boolean;
}

function makeInitialState(args: UseTreeRunnerArgs): RunnerState {
  const baseTree = getTree(args.initialTreeSource);
  const base: RunnerState = {
    algorithmId: args.initialAlgorithmId,
    treeSource: args.initialTreeSource,
    baseTree,
    events: [],
    snapshots: [],
    stepIndex: 0,
    visual: emptyVisual(),
    tree: cloneTree(baseTree),
    status: 'idle',
    stats: { elapsedMs: 0 },
    speed: args.initialSpeed,
    targetValue: args.initialTargetValue,
    tooManyEvents: false,
  };
  return rebuild(base, baseTree, args.initialAlgorithmId, args.initialTargetValue);
}

export function useTreeRunner(args: UseTreeRunnerArgs) {
  const [state, dispatch] = useReducer(reducer, args, makeInitialState);
  const soundRef = useRef(args.soundEnabled);
  soundRef.current = args.soundEnabled;
  const pendingRef = useRef(0);

  useAnimationFrame(state.status === 'playing', (dt) => {
    const stepsPerSec = 3 * state.speed;
    pendingRef.current += (dt / 1000) * stepsPerSec;
    const whole = Math.floor(pendingRef.current);
    if (whole <= 0) return;
    pendingRef.current -= whole;

    if (soundRef.current) {
      const end = Math.min(state.events.length, state.stepIndex + whole);
      const playSteps = Math.min(whole, 4);
      const start = Math.max(state.stepIndex, end - playSteps);
      const n = state.tree.nodes.size;
      for (let k = start; k < end; k++) {
        const ev = state.events[k];
        if (ev.type === 'visit-node') quack(ev.nodeId + 1, n);
        else if (ev.type === 'compare') splash(ev.nodeId + 1, n);
        else if (ev.type === 'swap-values') drip(ev.nodeIdA + 1, n);
      }
    }

    dispatch({ type: 'advance', steps: whole, dtMs: dt });
  });

  const actions = useMemo(
    () => ({
      setAlgorithm: (algorithmId: string) => dispatch({ type: 'set-algorithm', algorithmId }),
      setTreeSource: (source: TreeSource) => dispatch({ type: 'set-tree-source', source }),
      setSpeed: (speed: number) => dispatch({ type: 'set-speed', speed }),
      setTargetValue: (value: number) => dispatch({ type: 'set-target-value', value }),
      play: () => dispatch({ type: 'play' }),
      pause: () => dispatch({ type: 'pause' }),
      reset: () => dispatch({ type: 'reset' }),
      stepForward: () => dispatch({ type: 'step-forward' }),
      stepBack: () => dispatch({ type: 'step-back' }),
      jumpTo: (index: number) => dispatch({ type: 'jump-to', index }),
    }),
    [],
  );

  useEffect(() => {
    if (state.stepIndex >= state.events.length && state.status === 'playing') {
      dispatch({ type: 'pause' });
    }
  }, [state.stepIndex, state.events.length, state.status]);

  const toggle = useCallback(() => {
    if (state.status === 'playing') actions.pause();
    else if (state.stepIndex >= state.events.length) {
      actions.reset();
      queueMicrotask(() => actions.play());
    } else actions.play();
  }, [state.status, state.stepIndex, state.events.length, actions]);

  const progress = state.events.length > 0 ? state.stepIndex / state.events.length : 0;

  return { state, actions, toggle, progress };
}
