import React, { useMemo, useState } from 'react';
import { ReactFlow, Controls, MiniMap, Background, MarkerType } from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import '@xyflow/react/dist/style.css';

function status(state, l) {
  const evidence = state.results?.[l.id];
  if (evidence?.met) return 'Meets criterion';
  if (evidence && !evidence.correct) return 'Needs practice';
  if (state.reviewed?.[l.id]) return 'Reviewed';
  return state.resume?.concept === l.id || evidence ? 'In progress' : 'Not started';
}

export default function Tree({ path, state, selected, choose }) {
  const [list, setList] = useState(() => path.lessons.length > 10 || matchMedia('(max-width:760px)').matches);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState([]);
  const { nodes, edges } = useMemo(() => {
    const layout = new dagre.graphlib.Graph()
      .setGraph({ rankdir: 'TB', ranksep: 35, nodesep: 24 })
      .setDefaultEdgeLabel(() => ({}));
    const hidden = new Set();
    for (const lesson of path.lessons) {
      if (lesson.requires.some((p) => collapsed.includes(p) || hidden.has(p))) hidden.add(lesson.id);
    }
    const visible = path.lessons.filter((l) => !hidden.has(l.id));
    const edges = [];
    for (const lesson of visible) {
      layout.setNode(lesson.id, { width: 220, height: 85 });
      for (const p of lesson.requires) {
        layout.setEdge(p, lesson.id);
        edges.push({
          id: p + '-' + lesson.id,
          source: p,
          target: lesson.id,
          markerEnd: { type: MarkerType.ArrowClosed },
          style: { stroke: '#73639c', strokeWidth: 2 },
        });
      }
    }
    dagre.layout(layout);
    const nodes = visible.map((l) => {
      const { x, y } = layout.node(l.id);
      const pending = l.requires.filter((p) => !state.reviewed?.[p]).length;
      const label = (
        <>
          <strong>{l.title}</strong>
          <br />
          {l.minutes} min · {status(state, l)}
          <br />
          {pending ? pending + ' prerequisites to review' : 'Ready'}{' '}
          {state.results?.[l.id]?.correct && '· Check passed'}
        </>
      );
      return {
        id: l.id,
        data: { label },
        position: { x: x - 110, y: y - 42 },
        ariaLabel: l.title,
        style: {
          width: 220,
          minHeight: 85,
          border: '2px solid #171717',
          background: selected === l.id ? '#d7f75b' : '#fcfaf4',
          fontSize: 14,
          color: '#171717',
          boxShadow: '3px 3px #171717',
        },
      };
    });
    return { nodes, edges };
  }, [path, state, selected, collapsed]);
  return (
    <section className="desk-panel tree">
      <div className="section-head">
        <h2>Learning tree</h2>
        <button onClick={() => setList(!list)}>{list ? 'Graph view' : 'List view'}</button>
      </div>
      <div className="actions">
        <input
          type="search"
          aria-label="Find concept"
          placeholder="Find a concept"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <small>
          {Object.keys(state.reviewed || {}).length} / {path.lessons.length} reviewed
        </small>
      </div>
      {list || query ? (
        <div className="timeline">
          {path.lessons
            .filter((l) => l.title.toLowerCase().includes(query.toLowerCase()))
            .map((l) => (
              <button key={l.id} aria-pressed={selected === l.id} onClick={() => choose(l.id)}>
                {l.title} · {l.minutes} min · {status(state, l)}
              </button>
            ))}
        </div>
      ) : (
        <div className="tree-view" onKeyDown={event=>{
          const key=event.target.closest('.react-flow__node')?.dataset.id
          if(key&&event.key==='Enter')choose(key)
        }}>
          <ReactFlow
            key={collapsed.join(',')}
            nodes={nodes}
            edges={edges}
            nodesDraggable={false}
            nodesConnectable={false}
            fitView
            minZoom={0.1}
            onNodeClick={(_, node) => choose(node.id)}
          >
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable />
            <Background />
          </ReactFlow>
        </div>
      )}
      {!list && !query && (
        <div className="actions">
          <button
            onClick={() =>
              setCollapsed(
                collapsed.includes(selected)
                  ? collapsed.filter((id) => id !== selected)
                  : [...collapsed, selected],
              )
            }
          >
            {collapsed.includes(selected) ? 'Expand' : 'Collapse'} branch
          </button>
          {!!collapsed.length && <button onClick={() => setCollapsed([])}>Show all</button>}
        </div>
      )}
    </section>
  );
}
