import type { NodeRole } from '../algorithms/types';

export const NODE_FILL: Record<NodeRole, string> = {
  default:  '#bfdbfe',
  current:  '#fde68a',
  visited:  '#bfdbfe',
  path:     '#fcd34d',
  found:    '#4ade80',
  inserted: '#86efac',
  deleted:  '#fca5a5',
  rotating: '#c4b5fd',
  compare:  '#fed7aa',
  done:     '#bfdbfe',
};

export const NODE_STROKE: Record<NodeRole, string> = {
  default:  '#93c5fd',
  current:  '#f59e0b',
  visited:  '#60a5fa',
  path:     '#b45309',
  found:    '#16a34a',
  inserted: '#15803d',
  deleted:  '#dc2626',
  rotating: '#7c3aed',
  compare:  '#fb923c',
  done:     '#93c5fd',
};

export const NODE_STROKE_WIDTH: Partial<Record<NodeRole, number>> = {
  current: 3,
  found: 3,
  path: 2.5,
  rotating: 2.5,
};

export interface LegendItem {
  fill: string;
  stroke: string;
  label: string;
}

export const LEGEND_ITEMS: LegendItem[] = [
  { fill: NODE_FILL.current,  stroke: NODE_STROKE.current,  label: 'Current' },
  { fill: NODE_FILL.compare,  stroke: NODE_STROKE.compare,  label: 'Compare' },
  { fill: NODE_FILL.visited,  stroke: NODE_STROKE.visited,  label: 'Visited' },
  { fill: NODE_FILL.path,     stroke: NODE_STROKE.path,     label: 'Path' },
  { fill: NODE_FILL.found,    stroke: NODE_STROKE.found,    label: 'Found' },
  { fill: NODE_FILL.inserted, stroke: NODE_STROKE.inserted, label: 'Inserted' },
  { fill: NODE_FILL.deleted,  stroke: NODE_STROKE.deleted,  label: 'Deleted' },
  { fill: NODE_FILL.rotating, stroke: NODE_STROKE.rotating, label: 'Rotating' },
];
