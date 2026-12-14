import React from 'react';
import { ReactFlow, Controls, Background, MarkerType } from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import '@xyflow/react/dist/style.css';

// Use generated graph IDs so arbitrary paths never serve as graphlib object keys.
export function mapImports(files) {
  const names = Object.keys(files);
  const graph = new dagre.graphlib.Graph()
    .setGraph({ ranksep: 48, nodesep: 25 })
    .setDefaultEdgeLabel(() => ({}));
  const edges = [];
  const imports = new Map();
  names.forEach((name, i) => {
    graph.setNode(String(i), { width: 190, height: 54 });
    const lines = files[name].split('\n').filter((line) => /\b(import|require|from|include)\b/.test(line));
    const terms = new Set(lines.join(' ').match(/[\w$-]+/g));
    const related = names.filter((other, j) => i !== j && terms.has(other.split('/').at(-1).split('.')[0]));
    imports.set(name, related);
    for (const target of related) {
      const a = String(i),
        b = String(names.indexOf(target));
      graph.setEdge(a, b);
      edges.push({
        id: a + '-' + b,
        source: a,
        target: b,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: { stroke: '#947bcf', strokeWidth: 2 },
      });
    }
  });
  dagre.layout(graph);
  const nodes = names.map((name, i) => {
    const id = String(i),
      { x, y } = graph.node(id);
    return {
      id,
      ariaLabel: name,
      position: { x: x - 95, y: y - 27 },
      data: { name, label: <strong title={name}>{name.length > 35 ? '…' + name.slice(-34) : name}</strong> },
    };
  });
  return { imports, nodes, edges };
}

export default function DependencyMap({ map, selected, choose }) {
  const nodes = map.nodes.map((node) => ({
    ...node,
    style: {
      width: 190,
      height: 54,
      padding: 7,
      lineHeight: '18px',
      background: node.data.name === selected ? '#d7f75b' : '#fcfaf4',
      color: '#171717',
      border: '2px solid',
      boxShadow: '3px 3px #171717',
    },
  }));
  return (
    <div className="tree-view" style={{ height: 310 }} aria-label="File dependency map">
      <ReactFlow
        key={nodes.length}
        nodes={nodes}
        edges={map.edges}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        minZoom={0.05}
        maxZoom={2}
        onNodeClick={(_, node) => choose(node.data.name)}
      >
        <Controls showInteractive={false} />
        <Background />
      </ReactFlow>
    </div>
  );
}
