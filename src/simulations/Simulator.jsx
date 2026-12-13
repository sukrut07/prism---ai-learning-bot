import Regression from './Regression';
import React, { useEffect, useMemo, useState } from 'react';
import { simulate } from './graph';

const initial = { vertices: 'A B C D E', edges: 'A B 4\nA C 1\nB C 2\nB D 1\nC D 5\nD E 3', source: 'A' };

function Heap() {
  const [heap, setHeap] = useState([3, 7, 5]);
  function extract() {
    const next = heap.slice();
    const last = next.pop();
    if (next.length) {
      let i = 0;
      while (i * 2 + 1 < next.length) {
        let child = i * 2 + 1;
        if (next[child + 1] < next[child]) child++;
        if (next[child] >= last) break;
        next[i] = next[child];
        i = child;
      }
      next[i] = last;
    }
    setHeap(next);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const value = Number(new FormData(e.target).get('value'));
        const next = heap.slice();
        let i = next.length;
        while (i && next[(i - 1) >> 1] > value) {
          next[i] = next[(i - 1) >> 1];
          i = (i - 1) >> 1;
        }
        next[i] = value;
        setHeap(next);
      }}
    >
      <h3>Min-heap array</h3>
      <p aria-live="polite">{heap.join(' · ') || 'Empty'}</p>
      <label>
        Priority
        <input type="number" name="value" required defaultValue="2" />
      </label>
      <button className="action">Insert</button>{' '}
      <button type="button" disabled={!heap.length} onClick={extract}>
        Extract minimum
      </button>
    </form>
  );
}

export default function Simulator({ algorithm, saved, onSave }) {
  const [input, setInput] = useState(() =>
    saved ? JSON.parse(saved) : { ...initial, mode: algorithm, step: 0 },
  );
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const { vertices, edges, source, mode, step } = input;
  const trace = useMemo(() => {
    try {
      const nodes = vertices.trim().split(/\s+/);
      const links = edges.trim()
        ? edges
            .trim()
            .split('\n')
            .map((row) => {
              const [a, b, w, ...rest] = row.trim().split(/\s+/);
              return [a, b, rest.length ? NaN : Number(w)];
            })
        : [];
      return { nodes, links, frames: simulate(mode, nodes, links, source) };
    } catch (e) {
      return { error: e.message };
    }
  }, [vertices, edges, source, mode]);
  const last = (trace.frames?.length ?? 1) - 1;
  useEffect(() => {
    if (!playing || step >= last) return;
    const timer = setTimeout(() => setInput((prev) => ({ ...prev, step: prev.step + 1 })), 1100 / speed);
    return () => clearTimeout(timer);
  }, [playing, step, speed, last]);
  if (algorithm === 'Regression') return <Regression />;
  if (algorithm === 'Heap') return <Heap />;
  const frame = trace.frames?.[step];
  const points = Object.fromEntries(
    (trace.nodes || []).map((v, i) => {
      const angle = (i * 2 * Math.PI) / trace.nodes.length - Math.PI / 2;
      return [v, [220 + 168 * Math.cos(angle), 138 + 105 * Math.sin(angle)]];
    }),
  );
  function edit(patch) {
    setPlaying(false);
    setInput({ ...input, step: 0, ...patch });
  }
  return (
    <div className="simulation">
      <label>
        Algorithm
        <select value={mode} onChange={(e) => edit({ mode: e.target.value })}>
          {['BFS', 'DFS', 'Dijkstra', 'Prim'].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
      <details>
        <summary>Edit undirected graph</summary>
        <label>
          Vertices
          <input value={vertices} onChange={(e) => edit({ vertices: e.target.value })} />
        </label>
        <label>
          Start vertex
          <input value={source} onChange={(e) => edit({ source: e.target.value })} />
        </label>
        <label>
          Edges · from, to and weight separated by spaces
          <textarea rows="6" value={edges} onChange={(e) => edit({ edges: e.target.value })} />
        </label>
      </details>
      {trace.error && <p role="alert">{trace.error}</p>}
      {frame && (
        <>
          <svg viewBox="0 0 440 280" role="img" aria-label={edges + '; visited ' + frame.visited.join(', ')}>
            {trace.links.map(([a, b, w]) => {
              const [x, y] = points[a],
                [u, v] = points[b];
              const selected = frame.selected.some(([j, k]) => (j === a && k === b) || (k === a && j === b));
              return (
                <g key={a + '-' + b}>
                  <line
                    x1={x}
                    y1={y}
                    x2={u}
                    y2={v}
                    stroke={selected ? '#9771dd' : 'currentColor'}
                    strokeWidth={selected ? 5 : 1.5}
                  />
                  <text
                    x={(x + u) / 2}
                    y={(y + v) / 2}
                    textAnchor="middle"
                    stroke="var(--paper)"
                    paintOrder="stroke"
                    strokeWidth="5"
                    fill="currentColor"
                  >
                    {w}
                  </text>
                </g>
              );
            })}
            {trace.nodes.map((v) => (
              <g key={v} transform={'translate(' + points[v] + ')'}>
                <circle
                  r="20"
                  stroke="#171717"
                  strokeWidth="2"
                  fill={
                    frame.visited.includes(v) ? '#d7f75b' : frame.values[v] < Infinity ? '#ffd477' : 'white'
                  }
                />
                <text textAnchor="middle" y="5">
                  {v}
                </text>
              </g>
            ))}
          </svg>
          <p role="status">
            {step + 1} / {last + 1} · {frame.message}
          </p>
          <code>{frame.line}</code>
          <p>
            Visited · {frame.visited.join(' → ') || '—'}
            <br />
            {mode === 'DFS' ? 'Stack' : 'Queue'} · {frame.frontier.join(', ') || 'Empty'}
          </p>
          <p>
            {mode === 'Prim' ? 'Keys' : mode === 'Dijkstra' ? 'Distances' : 'Tree depth'} ·{' '}
            {trace.nodes
              .map((v) => v + ' ' + (frame.values[v] === Infinity ? '∞' : frame.values[v]))
              .join(' · ')}
          </p>
          <div className="actions">
            <button disabled={!step} onClick={() => edit({ step: step - 1 })}>
              Previous
            </button>
            <button disabled={step === last} onClick={() => edit({ step: step + 1 })}>
              Next step
            </button>
            <button disabled={step === last} onClick={() => setPlaying(!playing)}>
              {playing && step < last ? 'Pause' : 'Play'}
            </button>
            <button onClick={() => edit({})}>Reset</button>
            <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
            {onSave && <button onClick={() => onSave(JSON.stringify(input))}>Save step</button>}
          </div>
        </>
      )}
    </div>
  );
}
