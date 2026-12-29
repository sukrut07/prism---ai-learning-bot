import React, { useState, useEffect } from 'react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../../workspace/api';
import { useJob, read, store } from './Common';

const models = {
  'Linear regression': '',
  'Logistic regression': 'Regularization inverse × 10',
  KNN: 'Neighbors',
  'K-means': 'Clusters',
  'Decision tree': 'Maximum depth',
  'Random forest': 'Trees',
  'Neural network': 'Hidden units',
  PCA: '',
};
const scenes = [
  'Gradient descent',
  'Sorting',
  'Probability',
  'CPU scheduling',
  'Ball trajectory',
  'Genetic search',
  'Fuzzy logic',
  ...Object.keys(models),
];
function resolve(text) {
  const q = text.toLowerCase();
  return (
    scenes.find((k) => q.includes(k.toLowerCase())) ||
    [
      ['converg|quadratic|gradient|loss', 0],
      ['sort', 1],
      ['coin|probab', 2],
      ['schedul|cpu', 3],
      ['projectile|trajectory|parabol', 4],
      ['genetic', 5],
      ['fuzzy', 6],
      ['regress', 7],
      ['cluster|means', 10],
      ['neur', 13],
      ['principal', 14],
    ].find(([r]) => RegExp(r).test(q))?.[1]
  );
}
function Range({ label, value, set, min, max, step = 1 }) {
  return (
    <label>
      {label} · <b>{value}</b>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Plot({ points, label }) {
  return (
    <div className="plot">
      <ResponsiveContainer width="100%" height={230}>
        <LineChart data={points} margin={{ left: 0, right: 22, top: 12, bottom: 4 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 5" />
          <XAxis dataKey="step" stroke="currentColor" />
          <YAxis width={56} tickFormatter={(n) => Number(n.toPrecision(3))} stroke="currentColor" />
          <Tooltip contentStyle={{ color: '#171717' }} />
          <Line
            type="linear"
            dataKey="value"
            name={label}
            stroke="#9765ea"
            strokeWidth={3}
            dot={points.length < 40}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
function Model({ mode, base, log, preset }) {
  const [size, setSize] = useState(preset?.parameter ?? 5),
    [noise, setNoise] = useState(preset?.noise ?? 0.22),
    [data, setData] = useState(null);
  const job = useJob();
  const regression = mode === 'Linear regression',
    projection = mode === 'PCA';
  return (
    <>
      <p>
        Train on 240 synthetic two-moon samples. Supervised models use 180 training examples and 60 held-out
        examples. K-means uses all points.
      </p>
      {models[mode] && (
        <Range
          label={models[mode]}
          min={2}
          max={20}
          value={size}
          set={(n) => {
            setSize(n);
            setData(null);
          }}
        />
      )}
      <Range
        label="Noise"
        min={0}
        max={0.6}
        step={0.02}
        value={noise}
        set={(n) => {
          setNoise(n);
          setData(null);
        }}
      />
      <button
        className="action"
        disabled={job.pending}
        onClick={() =>
          job.run(async () => setData(await api(base + '/train', 'POST', { model: mode, size, noise })))
        }
      >
        Run experiment
      </button>
      {job.feedback}
      {data && (
        <>
          <div className="studio-banner">
            {data.metric} · <strong>{data.score.toFixed(4)}</strong>
          </div>
          <svg viewBox="0 0 550 300" className="viz" aria-label="Model output">
            {data.points.map(([x, y, p, a], i) => (
              <g key={i} transform="translate(230 175) scale(86 -70)">
                {(regression || projection) && (
                  <line
                    x1={x}
                    y1={y}
                    x2={projection ? p : x}
                    y2={projection ? a : p}
                    stroke="#9562e2"
                    strokeWidth=".018"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r=".05"
                  fill={regression || projection ? '#472789' : 'hsl(' + ((p * 139 + 75) % 360) + ' 78% 65%)'}
                  stroke={a !== undefined && !projection && p !== a ? 'red' : '#222'}
                  strokeWidth=".016"
                />
              </g>
            ))}
          </svg>
          <p>
            {regression
              ? 'Lines show errors predicting y from x.'
              : projection
                ? 'Lines run to the one-component reconstruction.'
                : mode === 'K-means'
                  ? 'Color shows assigned cluster.'
                  : 'Colors show predicted class. Red outlines show incorrect predictions.'}
          </p>
          <button
            onClick={() =>
              log({
                model: mode,
                config: 'Noise ' + noise + ' ' + (models[mode] ? models[mode] + ' ' + size : ''),
                result: data.metric + ' ' + data.score.toFixed(4),
              })
            }
          >
            Save to experiment tracker
          </button>
        </>
      )}
    </>
  );
}
function Experiment({ mode, log, preset }) {
  const [rate, setRate] = useState(preset?.rate ?? 0.1),
    [n, setN] = useState(preset?.steps ?? 10),
    [t, setT] = useState(preset?.steps ?? 10),
    [playing, play] = useState(false),
    [param, setParam] = useState(preset?.parameter ?? 5),
    [metric, setMetric] = useState('Parameter');
  useEffect(() => {
    if (!playing) return;
    if (t >= n) {
      play(false);
      return;
    }
    const id = setTimeout(() => setT(t + 1), 240);
    return () => clearTimeout(id);
  }, [playing, t, n]);
  const steps = Array.from({ length: t + 1 }, (_, i) => i);
  let content, controls;
  if (mode === 'Gradient descent') {
    const w = (i) => 5 * (1 - Math.pow(1 - 2 * rate, i)),
      loss = (i) => (w(i) - 5) ** 2;
    controls = <Range label="Learning rate" min={0.01} max={1.1} step={0.01} value={rate} set={setRate} />;
    content = (
      <>
        <p>Minimize L(w) = (w − 5)² from w = 0. Each update subtracts the learning rate times 2(w − 5).</p>
        <div className="studio-grid">
          {[
            ['Parameter', w],
            ['Loss', loss],
          ].map(([name, f]) => (
            <button
              key={name}
              className="metric"
              aria-pressed={metric === name}
              onClick={() => setMetric(name)}
            >
              {name}
              <strong>{f(t).toFixed(4)}</strong>
            </button>
          ))}
        </div>
        <Plot
          points={steps.map((i) => ({ step: i, value: metric === 'Parameter' ? w(i) : loss(i) }))}
          label={metric}
        />
        <button
          onClick={() =>
            log({ model: mode, config: 'η = ' + rate + ', steps ' + t, result: 'Loss ' + loss(t).toFixed(4) })
          }
        >
          Save to experiment tracker
        </button>
      </>
    );
  } else {
    controls = (
      <Range
        label={
          {
            Sorting: 'Array length',
            Probability: 'Heads threshold / 10',
            'CPU scheduling': 'First job length',
            'Ball trajectory': 'Initial upward speed',
            'Genetic search': 'Mutation span',
            'Fuzzy logic': 'Temperature × 4',
          }[mode]
        }
        min={2}
        max={10}
        value={param}
        set={setParam}
      />
    );
    if (mode === 'Sorting') {
      const values = Array.from({ length: param }, (_, i) => param - i);
      let k = 0;
      for (let end = param - 1; end > 0; end--)
        for (let i = 0; i < end; i++)
          if (k++ < t && values[i] > values[i + 1]) [values[i], values[i + 1]] = [values[i + 1], values[i]];
      content = (
        <>
          <p>Bubble sort · one comparison per step, starting in reverse order.</p>
          <div className="sort-bars">
            {values.map((x) => (
              <strong key={x} style={{ height: x * 16 + 30 }}>
                {x}
              </strong>
            ))}
          </div>
        </>
      );
    } else if (mode === 'CPU scheduling') {
      const jobs = [param, 3, 7, 2];
      content = (
        <>
          <p>
            One tick per step. Compare first-come first-served with shortest-job-first for jobs arriving at
            time zero.
          </p>
          {[jobs, [...jobs].sort((a, b) => a - b)].map((arr, k) => (
            <div key={k}>
              <b>{k ? 'Shortest first' : 'In arrival order'}</b>
              <div className="flow">
                {arr.map((x, i) => (
                  <span key={i}>
                    {Math.max(0, Math.min(x, t - arr.slice(0, i).reduce((a, b) => a + b, 0)))} / {x} ticks
                  </span>
                ))}
              </div>
            </div>
          ))}
        </>
      );
    } else if (mode === 'Fuzzy logic') {
      const v = Math.max(0, Math.min(1, (param * 4 - 15) / 20));
      return (
        <>
          {controls}
          <p>At {param * 4}°C a linear fan controller blends two rules between 15°C and 35°C.</p>
          <div className="studio-banner">
            Cool · {(1 - v).toFixed(2)}　 Warm · {v.toFixed(2)}　 Fan · {Math.round(v * 100)}%
          </div>
        </>
      );
    } else {
      let seed = 131,
        heads = 0,
        pop = [-8, -2, 1, 12],
        best = 0;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      const points = steps.map((i) => {
        if (i && rand() < param / 10) heads++;
        if (i) {
          const parents = pop.sort((a, b) => Math.abs(a - 5) - Math.abs(b - 5)).slice(0, 2);
          pop = [
            ...parents,
            ...Array.from({ length: 8 }, () => (parents[0] + parents[1]) / 2 + (rand() - 0.5) * param),
          ];
        }
        best = Math.min(...pop.map((x) => (x - 5) ** 2));
        const time = i / 10;
        return {
          step: i,
          value:
            mode === 'Probability'
              ? heads / (i || 1)
              : mode === 'Genetic search'
                ? best
                : Math.max(0, param * time - 4.905 * time * time),
        };
      });
      content = (
        <>
          <p>
            {mode === 'Probability'
              ? 'Running fraction of heads in seeded coin flips. Target ' + param / 10
              : mode === 'Genetic search'
                ? 'Best squared distance to 5 after selecting two parents, averaging and mutating.'
                : 'Height in metres of a tossed ball at 0.1 second intervals, ignoring air resistance.'}
          </p>
          <Plot points={points} label={mode} />
        </>
      );
    }
  }
  return (
    <>
      {controls}
      <Range
        label="Iterations"
        min={1}
        max={60}
        value={n}
        set={(x) => {
          setN(x);
          setT(x);
          play(false);
        }}
      />
      <div className="actions">
        <button
          className="action"
          onClick={() => {
            if (t >= n) setT(0);
            play(!playing);
          }}
        >
          {playing ? 'Pause' : 'Animate'}
        </button>
        <button
          onClick={() => {
            play(false);
            setT((t + 1) % (n + 1));
          }}
        >
          Next step
        </button>
        <button
          onClick={() => {
            play(false);
            setT(0);
          }}
        >
          Reset
        </button>{' '}
        Step {t} / {n}
      </div>
      {content}
    </>
  );
}
export default function Playgrounds({ base, initial, act, state, go }) {
  const [mode, setMode] = useState(initial.scene || scenes[0]),
    [error, setError] = useState('');
  const job = useJob();
  const [preset, setPreset] = useState(() =>
    initial.experiment
      ? {
          parameter: initial.experiment.size,
          noise: initial.experiment.noise,
          objective: initial.hypothesis || 'Compare the result with a different noise level.',
        }
      : null,
  );
  function log(row) {
    store(
      act,
      'experiments',
      [{ ...row, hypothesis: preset?.objective || 'Playground run' }, ...read(state, 'experiments')].slice(
        0,
        24,
      ),
    );
  }
  return (
    <>
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          const prompt = new FormData(e.target).get('topic');
          setError('');
          setPreset(null);
          if (e.nativeEvent.submitter?.value === 'local') {
            job.run(async () => {
              const data = await api(base + '/local-model', 'POST', { prompt });
              setPreset(data);
              setMode(data.scene);
            });
            return;
          }
          if (e.nativeEvent.submitter?.value === 'ai') {
            job.run(async () => {
              const data = await api(base + '/scene', 'POST', { mode: 'simulation', prompt });
              setPreset(data);
              setMode(data.scene);
            });
            return;
          }
          const result = resolve(prompt);
          if (result == null) {
            setError('Choose a supported simulation from the list below.');
            return;
          }
          setMode(typeof result === 'number' ? scenes[result] : result);
          setError('');
        }}
      >
        <label>
          Concept
          <input required name="topic" placeholder="Try sorting or neural networks" />
        </label>
        <button className="secondary" disabled={job.pending}>
          Build playground
        </button>
        <button className="secondary" value="local" disabled={job.pending}>
          Suggest model with Ollama
        </button>
        <button className="action" value="ai" disabled={job.pending}>
          Configure with Gemini
        </button>
      </form>
      {job.feedback}
      {preset && <p className="studio-banner">{preset.objective}</p>}
      {error && <p role="alert">{error}</p>}
      <label>
        Simulation
        <select
          value={mode}
          onChange={(e) => {
            setPreset(null);
            setMode(e.target.value);
            setError('');
          }}
        >
          {scenes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {Object.hasOwn(models, mode) ? (
        <Model key={mode + JSON.stringify(preset)} {...{ base, mode, log, preset }} />
      ) : (
        <Experiment key={mode + JSON.stringify(preset)} {...{ mode, log, preset }} />
      )}
      {!!read(state, 'experiments').length && (
        <button className="text-button" onClick={() => go('research', { mode: 'Experiment tracker' })}>
          Compare saved runs ↗
        </button>
      )}
    </>
  );
}
