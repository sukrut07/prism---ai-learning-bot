import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../workspace/api';
import { useJob, tabs } from './Common';
import './studio.css';

const palette = ['#202024', '#6741bf', '#c22d4b', '#087564', '#155ac2'];
function draw(ctx, { points, tool, color, text }) {
  const [x, y] = points[0],
    [a, b] = points.at(-1);
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (tool === 'Box') ctx.rect(x, y, a - x, b - y);
  else if (tool === 'Ellipse')
    ctx.ellipse((x + a) / 2, (y + b) / 2, Math.abs(a - x) / 2, Math.abs(b - y) / 2, 0, 0, Math.PI * 2);
  else if (tool === 'Text') {
    ctx.fillStyle = color;
    ctx.font = '22px sans-serif';
    ctx.fillText(text, x, y);
  } else {
    ctx.moveTo(x, y);
    if (tool === 'Pen') points.forEach((p) => ctx.lineTo(...p));
    else ctx.lineTo(a, b);
  }
  ctx.stroke();
}
function tidy(mark) {
  const xs = mark.points.map((p) => p[0]),
    ys = mark.points.map((p) => p[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys);
  const [x, y] = mark.points[0],
    [a, b] = mark.points.at(-1);
  if (Math.hypot(x - a, y - b) > Math.hypot(right - left, bottom - top) * 0.4)
    return { ...mark, tool: 'Line' };
  const corners = mark.points.some(
    ([i, j]) =>
      Math.min(right - i, i - left) < (right - left) * 0.09 &&
      Math.min(j - top, bottom - j) < (bottom - top) * 0.09,
  );
  return {
    ...mark,
    tool: corners ? 'Box' : 'Ellipse',
    points: [
      [left, top],
      [right, bottom],
    ],
  };
}
export default function Board({ base, viewer = false, go }) {
  const canvas = useRef(null),
    stroke = useRef(null);
  const [tool, setTool] = useState('Pen'),
    [color, setColor] = useState(palette[0]),
    [text, setText] = useState('');
  const [snap, setSnap] = useState(false),
    [result, setResult] = useState(null);
  const [challenge, setChallenge] = useState('');
  const client = useQueryClient(),
    key = ['board', base, viewer];
  const job = useJob();
  const { data, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api(base + '/board'),
    refetchInterval: (q) => (q.state.data?.shared ? 3000 : false),
    gcTime: 0,
  });
  function paint() {
    if (!canvas.current) return;
    const ctx = canvas.current.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 900, 480);
    data?.marks.forEach((m) => draw(ctx, m));
    if (stroke.current) draw(ctx, stroke.current);
  }
  useEffect(paint, [data]);
  function change(change, mark) {
    job.run(async () => {
      try {
        await client.cancelQueries({ queryKey: key });
        const updated = await api(base + '/board', 'PATCH', {
          change,
          mark,
          revision: data.revision,
          challenge,
        });
        client.setQueryData(key, updated);
      } catch (e) {
        await refetch();
        paint();
        throw e;
      }
    });
  }
  function point(e) {
    const rect = canvas.current.getBoundingClientRect();
    return [
      Math.round(((e.clientX - rect.left) * 900) / rect.width),
      Math.round(((e.clientY - rect.top) * 480) / rect.height),
    ];
  }
  function begin(e) {
    if (job.pending || stroke.current || e.button !== 0) return;
    const start = point(e);
    if (tool === 'Text' && !text.trim()) return;
    canvas.current.setPointerCapture(e.pointerId);
    stroke.current = { tool, color, text: tool === 'Text' ? text : '', points: [start] };
    paint();
  }
  function move(e) {
    const mark = stroke.current;
    if (!mark || !canvas.current.hasPointerCapture(e.pointerId)) return;
    if (mark.points.length >= 320) mark.points = mark.points.filter((_, i) => i % 2 === 0);
    mark.points.push(point(e));
    paint();
  }
  function finish(e) {
    if (!stroke.current || !canvas.current.hasPointerCapture(e.pointerId)) return;
    move(e);
    const mark = stroke.current;
    stroke.current = null;
    change('draw', snap && mark.tool === 'Pen' ? tidy(mark) : mark);
  }
  if (error)
    return (
      <p role="alert">
        {error.message} <button onClick={() => refetch()}>Refresh board</button>
      </p>
    );
  if (!data) return <p>Loading whiteboard…</p>;
  return (
    <div className="studio">
      {data.shared && (
        <p className="studio-banner">
          Shared board · {data.challenge || 'Draw together'} · updates every 3 seconds
        </p>
      )}
      {tabs(['Pen', 'Line', 'Box', 'Ellipse', 'Text'], tool, setTool)}
      <div className="actions">
        {palette.map((c) => (
          <button
            key={c}
            aria-label={'Ink ' + c}
            style={{
              background: c,
              width: 32,
              height: 32,
              borderRadius: 20,
              outline: color === c ? '3px solid var(--ink)' : 'none',
              outlineOffset: 2,
            }}
            onClick={() => setColor(c)}
          />
        ))}
        {tool === 'Pen' && (
          <label>
            <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Tidy sketch
          </label>
        )}
        {tool === 'Text' && (
          <label>
            Label, then tap the board
            <input value={text} maxLength={100} onChange={(e) => setText(e.target.value)} />
          </label>
        )}
      </div>
      <canvas
        aria-label="Drawing board"
        width={900}
        height={480}
        ref={canvas}
        className="sketch"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={() => {
          stroke.current = null;
          paint();
        }}
      />
      <div className="actions">
        <button disabled={job.pending || !data.marks.length} onClick={() => change('undo')}>
          Undo my last mark
        </button>
        {!viewer && (
          <>
            <button
              disabled={job.pending}
              onClick={() => window.confirm('Clear all marks?') && change('clear')}
            >
              Clear board
            </button>
            <button
              className="secondary"
              disabled={job.pending || !data.marks.length}
              onClick={() =>
                job.run(async () =>
                  setResult(
                    await api(base + '/board/read', 'POST', {
                      png: canvas.current.toDataURL().split(',')[1],
                    }),
                  ),
                )
              }
            >
              Send drawing to Gemini Vision
            </button>
            <button onClick={() => go('playground')}>Animate a concept ↗</button>
          </>
        )}
      </div>
      {job.feedback}
      {result && (
        <article className="study-piece">
          <h3>Recognized notes</h3>
          <p>{result.transcript}</p>
          <p>{result.feedback}</p>
          <div className="flow">
            {result.steps.map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </div>
        </article>
      )}
      {!viewer && (
        <details>
          <summary>Collaborative challenge</summary>
          <p>
            Opening the board gives current and future notebook members access to every mark. They can add
            drawings and undo their own marks.
          </p>
          {!data.shared && (
            <label>
              Challenge
              <input
                maxLength={200}
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                placeholder="Draw two paths and compare their costs"
              />
            </label>
          )}
          <button
            disabled={job.pending}
            className="action"
            onClick={() => change(data.shared ? 'close' : 'share')}
          >
            {data.shared ? 'Close to members' : 'Open board to members'}
          </button>
        </details>
      )}
    </div>
  );
}
