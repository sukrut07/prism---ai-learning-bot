import React, { useState } from 'react';

export default function Regression() {
  const [w, setW] = useState(0),
    [b, setB] = useState(0),
    [relu, setRelu] = useState(false);
  const points = [
    [-2, 0],
    [-1, 0],
    [0, 1],
    [1, 3],
    [2, 5],
  ];
  const predict = (x) => (relu ? Math.max(0, w * x + b) : w * x + b);
  const errors = points.map(([x, y]) => predict(x) - y);
  const loss = errors.reduce((sum, error) => sum + error ** 2, 0) / points.length;
  function step() {
    let dw = 0,
      db = 0;
    points.forEach(([x], i) => {
      if (relu && w * x + b <= 0) return;
      const gradient = (2 * errors[i]) / points.length;
      dw += gradient * x;
      db += gradient;
    });
    setW(w - 0.1 * dw);
    setB(b - 0.1 * db);
  }
  return (
    <section>
      <h3>Fit five observations</h3>
      <svg viewBox="0 0 340 230" role="img" aria-label="Observed values and predictions listed below">
        <path d="M20 165H320 M170 10V220" stroke="currentColor" />
        <polyline
          points={Array.from({ length: 101 }, (_, i) =>
            [20 + i * 3, 165 - 23 * predict((i - 50) / 25)].join(','),
          ).join(' ')}
          fill="none"
          stroke="#9870db"
          strokeWidth="3"
        />
        {points.map(([x, y]) => (
          <circle
            key={x}
            cx={170 + x * 75}
            cy={165 - y * 23}
            r="6"
            fill="#d7f75b"
            stroke="#171717"
            strokeWidth="2"
          />
        ))}
      </svg>
      <label>
        Weight · {w.toFixed(2)}
        <input type="range" min="-3" max="3" step="0.01" value={w} onChange={(e) => setW(+e.target.value)} />
      </label>
      <label>
        Bias · {b.toFixed(2)}
        <input type="range" min="-3" max="4" step="0.01" value={b} onChange={(e) => setB(+e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={relu} onChange={(e) => setRelu(e.target.checked)} /> Apply ReLU
      </label>
      <p>
        Observed · {points.map((p) => p[1]).join(', ')}
        <br />
        Predicted · {points.map(([x]) => predict(x).toFixed(2)).join(', ')}
      </p>
      <p role="status">Mean squared error · {loss.toFixed(4)}</p>
      <div className="actions">
        <button onClick={step}>Gradient step · rate 0.1</button>
        <button
          onClick={() => {
            setW(0);
            setB(0);
            setRelu(false);
          }}
        >
          Reset
        </button>
      </div>
      {relu && w === 0 && b === 0 && <p>Move the bias above zero to activate the neuron.</p>}
    </section>
  );
}
