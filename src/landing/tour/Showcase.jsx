import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Comic from './Comic';
import './showcase.css';

const scenes = [
  ['Take a lesson', 'Build a graph, trace a path and test your answer.', 'Open Graph Algorithms', '/sample'],
  [
    'Find the gaps',
    'Turn your own notes into recall cards that stay in this browser.',
    'Make a study set',
    '/local/library',
  ],
  [
    'Try a challenge',
    'Use a demo profile to practise code and inspect your Skill DNA.',
    'Try a learner profile',
    '/login',
  ],
];
const deck = [
  [
    'Optics',
    'Why does a prism split white light?',
    'Different wavelengths refract by different amounts in glass.',
  ],
  ['Algorithms', 'Which structure keeps breadth-first search in order?', 'A first-in, first-out queue.'],
  ['Python', 'What is the result of 17 % 5?', '2. Divide 17 by 5 and the remainder is 2.'],
  [
    'Memory',
    'What should you try before rereading your notes?',
    'Recall the idea from memory, then check and correct it.',
  ],
];
function useSwipe(change) {
  const start = useRef(null);
  return {
    onPointerDown(e) {
      if (e.target.closest('button,a')) return;
      start.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp(e) {
      const delta = start.current - e.clientX;
      if (start.current !== null && Math.abs(delta) > 32) change(Math.sign(delta));
      start.current = null;
    },
    onPointerCancel() {
      start.current = null;
    },
    onKeyDown(e) {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        change(e.key === 'ArrowLeft' ? -1 : 1);
      }
    },
  };
}

function Carousel() {
  const [index, pick] = useState(0);
  const [title, body, cta, url] = scenes[index];
  const swipe = useSwipe((dir) => pick(Math.min(scenes.length - 1, Math.max(0, index + dir))));
  return (
    <section className="tour" aria-label="Study tour" aria-roledescription="carousel" tabIndex={0} {...swipe}>
      <div
        key={index}
        className="tour-frame"
        style={{ backgroundColor: ['#ffce7d', '#a5e8ff', '#d9fb72'][index] }}
      >
        <Comic scene={index} />
      </div>
      <div className="tour-copy" aria-live="polite">
        <span className="eyebrow">PRISM / 0{index + 1}</span>
        <h2>{title}</h2>
        <p>{body}</p>
        <Link to={url}>{cta} ↗</Link>
        <div className="tour-dots">
          {scenes.map(([name], i) => (
            <button aria-label={name} aria-pressed={index === i} key={name} onClick={() => pick(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CardSwap() {
  const [index, pick] = useState(0),
    [answer, flip] = useState(false),
    [hover, over] = useState(false);
  const [auto, toggle] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  function move(dir) {
    flip(false);
    pick((i) => (i + dir + deck.length) % deck.length);
  }
  const swipe = useSwipe(move);
  useEffect(() => {
    if (!auto || hover || answer) return;
    const id = setInterval(() => move(1), 4000);
    return () => clearInterval(id);
  }, [auto, hover, answer, index]);
  return (
    <section
      aria-label="Recall deck"
      className="swap"
      {...swipe}
      onMouseEnter={() => over(true)}
      onMouseLeave={() => over(false)}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--shift', ((e.clientX - b.left) / b.width - 0.5) * 10 + 'px');
      }}
    >
      <div className="swap-deck">
        {deck.map(([name, prompt, solution], i) => {
          const level = (i - index + deck.length) % deck.length;
          return (
            <article
              key={name}
              className="swap-card"
              aria-hidden={level !== 0}
              style={{
                '--depth': level,
                '--card': ['#c9b5ff', '#d9fa71', '#ffb48c', '#a5e8ff'][i],
                zIndex: 4 - level,
              }}
            >
              <div className="eyebrow">
                0{i + 1} / {name.toUpperCase()} • {answer && !level ? 'ANSWER' : 'QUICK RECALL'}
              </div>
              <h3>{answer && !level ? solution : prompt}</h3>
              {!level && (
                <div className="swap-controls">
                  <button onClick={() => flip(!answer)}>{answer ? 'Question' : 'Reveal'}</button>
                  <button onClick={() => move(1)}>Next ↗</button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <button className="cycle" onClick={() => toggle(!auto)}>
        {auto ? 'Pause rotation' : 'Start rotation'}
      </button>
    </section>
  );
}
export default function Showcase() {
  return (
    <div className="showcase" id="study-tour" tabIndex={-1}>
      <Carousel />
      <CardSwap />
    </div>
  );
}
