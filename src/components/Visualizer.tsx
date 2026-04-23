import { memo, useRef, useState, useEffect, useMemo } from 'react';
import type { Tree } from '../lib/tree';
import type { TreeVisualState } from '../hooks/useTreeRunner';
import type { NodeRole } from '../algorithms/types';
import { NODE_FILL, NODE_STROKE, NODE_STROKE_WIDTH } from '../lib/visualColors';

const NODE_R = 20;
const PAD = 50;

interface Props {
  tree: Tree;
  visual: TreeVisualState;
  showDuck: boolean;
}

export const Visualizer = memo(function Visualizer({ tree, visual, showDuck }: Props) {
  const containerRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });

  useEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setSize({ w: Math.max(400, width), h: Math.max(300, height) });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const { sx, sy } = useMemo(() => {
    const allNodes = Array.from(tree.nodes.values());
    if (allNodes.length === 0) return { sx: () => size.w / 2, sy: () => PAD };

    const allX = allNodes.map(n => n.x);
    const allY = allNodes.map(n => n.y);
    const minX = Math.min(...allX), maxX = Math.max(...allX);
    const minY = Math.min(...allY), maxY = Math.max(...allY);

    const rangeX = Math.max(1, maxX - minX);
    const rangeY = Math.max(1, maxY - minY);

    const scaleX = (size.w - 2 * PAD) / rangeX;
    const scaleY = (size.h - 2 * PAD) / rangeY;
    const scale = Math.min(scaleX, scaleY, 2.5);

    const usedW = rangeX * scale;
    const offsetX = (size.w - usedW) / 2;

    return {
      sx: (x: number) => offsetX + (x - minX) * scale,
      sy: (y: number) => PAD + (y - minY) * scale,
    };
  }, [tree, size]);

  const lastActive = useMemo(() => {
    const entries = Object.entries(visual.nodeRoles);
    for (let i = entries.length - 1; i >= 0; i--) {
      const [id, role] = entries[i];
      if (role === 'current' || role === 'visited' || role === 'compare') return Number(id);
    }
    return null;
  }, [visual.nodeRoles]);

  const nodes = Array.from(tree.nodes.values());

  return (
    <div className="relative w-full" style={{ height: size.h }}>
      <svg
        ref={containerRef}
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="h-full w-full"
        aria-label="Tree visualization"
      >
        {/* Edges */}
        {nodes.map(node => {
          const px = sx(node.x), py = sy(node.y);
          return [node.leftId, node.rightId].map(childId => {
            if (childId === null) return null;
            const child = tree.nodes.get(childId);
            if (!child) return null;
            const cx = sx(child.x), cy = sy(child.y);
            const role: NodeRole = (visual.nodeRoles[childId] as NodeRole) ?? 'default';
            const highlighted = visual.highlightedPath.includes(childId) && visual.highlightedPath.includes(node.id);
            const stroke = highlighted ? '#f59e0b' : NODE_STROKE[role] ?? '#93c5fd';
            const sw = highlighted ? 2.5 : 1.5;
            return (
              <line
                key={`${node.id}-${childId}`}
                x1={px} y1={py}
                x2={cx} y2={cy}
                stroke={stroke}
                strokeWidth={sw}
                opacity={0.7}
              />
            );
          });
        })}

        {/* Nodes */}
        {nodes.map(node => {
          const cx = sx(node.x), cy = sy(node.y);
          const role: NodeRole = (visual.nodeRoles[node.id] as NodeRole) ?? 'default';
          const fill = NODE_FILL[role] ?? NODE_FILL.default;
          const stroke = NODE_STROKE[role] ?? NODE_STROKE.default;
          const sw = NODE_STROKE_WIDTH[role] ?? 2;
          const displayValue = visual.nodeValues[node.id] ?? node.value;

          const isAVL = tree.type === 'avl';
          const bf = isAVL
            ? (node.leftId !== null ? (tree.nodes.get(node.leftId)?.height ?? 0) : 0)
              - (node.rightId !== null ? (tree.nodes.get(node.rightId)?.height ?? 0) : 0)
            : null;

          return (
            <g key={node.id} transform={`translate(${cx},${cy})`}>
              {/* Ripple shadow */}
              <ellipse rx={NODE_R + 5} ry={NODE_R + 2} fill="#86efac" opacity={0.3} />
              <circle
                r={NODE_R}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="12"
                fontWeight="bold"
                fill="#1e3a5f"
                className="select-none"
              >
                {displayValue}
              </text>
              {isAVL && bf !== null && (
                <text
                  y={-NODE_R - 8}
                  textAnchor="middle"
                  fontSize="9"
                  fill={stroke}
                  fontWeight="600"
                  className="select-none"
                >
                  bf={bf}
                </text>
              )}
              {tree.type === 'heap' && (
                <text
                  y={NODE_R + 14}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#6b7280"
                  className="select-none"
                >
                  #{node.id}
                </text>
              )}
            </g>
          );
        })}

        {/* Duck mascot */}
        {showDuck && lastActive !== null && tree.nodes.has(lastActive) && (
          <g transform={`translate(${sx(tree.nodes.get(lastActive)!.x) - 10},${sy(tree.nodes.get(lastActive)!.y) - NODE_R - 22})`}>
            <DuckSVG />
          </g>
        )}
      </svg>
    </div>
  );
});

function DuckSVG() {
  return (
    <svg width="20" height="20" viewBox="0 0 40 40" fill="none">
      <ellipse cx="20" cy="28" rx="14" ry="10" fill="#FCD34D" />
      <circle cx="20" cy="16" r="9" fill="#FCD34D" />
      <circle cx="23" cy="13" r="3" fill="white" />
      <circle cx="24" cy="13" r="1.5" fill="#1e293b" />
      <path d="M27 17 Q33 15 31 20 Q27 20 27 17Z" fill="#F97316" />
      <ellipse cx="20" cy="28" rx="7" ry="5" fill="#3B82F6" />
    </svg>
  );
}
