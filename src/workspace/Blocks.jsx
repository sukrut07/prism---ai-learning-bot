import React, { lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { features } from './FeaturePanel';
const Simulator = lazy(() => import('../simulations/Simulator'));

function Chart({ values }) {
  const max = Math.max(...Object.values(values).map(Math.abs), 1);
  return Object.entries(values).map(([label, value]) => (
    <p key={label}>
      {label} · {value}
      <meter aria-label={label} min={-max} max={max} value={value} />
    </p>
  ));
}
function Quiz({ front, back }) {
  const [answer, setAnswer] = useState('');
  return (
    <div>
      <label>
        {front}
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </label>
      {answer.trim() && (
        <details>
          <summary>Compare your answer</summary>
          {back}
        </details>
      )}
    </div>
  );
}
const renderers = {
  text: ({ text }) => <p>{text}</p>,
  equation: ({ text }) => <pre>{text}</pre>,
  code: ({ text, language }) => (
    <>
      <strong>{language}</strong>
      <pre>{text}</pre>
    </>
  ),
  table: ({ headings, rows }) => (
    <div style={{ overflow: 'auto' }}>
      <table>
        <thead>
          <tr>
            {headings.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
  chart: Chart,
  simulation: ({ algorithm }) => (
    <details>
      <summary>Explore {algorithm}</summary>
      <Simulator algorithm={algorithm} />
    </details>
  ),
  flashcard: ({ front, back }) => (
    <details>
      <summary>{front}</summary>
      {back}
    </details>
  ),
  quiz: Quiz,
  concepts: ({ concepts }) => <p>{concepts.join(' → ')}</p>,
  action: ({ feature, book }) => (
    <Link to={'/workspace?book=' + book + '&feature=' + feature}>{features[feature]} ↗</Link>
  ),
};

export default function Blocks({ blocks, book }) {
  return blocks.map((block, i) => {
    const View = renderers[block.type];
    return View ? <View key={i} {...block} book={book} /> : null;
  });
}
