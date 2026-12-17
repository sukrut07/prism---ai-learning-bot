import React, { useId } from 'react';
import dagre from '@dagrejs/dagre';

export default function TutorDiagram({ nodes, edges, diagram }) {
  const arrow = useId().replace(/:/g, '');
  const g = new dagre.graphlib.Graph()
    .setGraph({ rankdir: diagram === 'flowchart' ? 'TB' : 'LR', marginx: 12, marginy: 12, ranksep: 44 })
    .setDefaultEdgeLabel(() => ({}));
  nodes.forEach((_, i) => g.setNode(String(i), { width: 188, height: 90 }));
  edges.forEach(([a, b]) => g.setEdge(String(a), String(b)));
  dagre.layout(g);
  const { width, height } = g.graph();
  return (
    <figure className="tutor-map" tabIndex={0} aria-label={diagram}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={edges.map(([a, b]) => nodes[a] + ' to ' + nodes[b]).join('. ')}
      >
        <defs>
          <marker id={arrow} markerWidth="7" markerHeight="7" refX="7" refY="3" orient="auto">
            <path d="M0 0L7 3L0 6Z" fill="currentColor" />
          </marker>
        </defs>
        {g.edges().map((e, i) => (
          <polyline
            key={i}
            points={g
              .edge(e)
              .points.map((p) => p.x + ',' + p.y)
              .join(' ')}
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            markerEnd={'url(#' + arrow + ')'}
          />
        ))}
        {nodes.map((n, i) => {
          const { x, y } = g.node(String(i));
          return (
            <foreignObject key={i} x={x - 94} y={y - 45} width="188" height="90">
              <div style={{ background: i ? '#e4dcff' : '#dbfa85' }}>{n}</div>
            </foreignObject>
          );
        })}
      </svg>
    </figure>
  );
}
