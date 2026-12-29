import React from 'react';
import { BookOpen, Timer, Video } from 'lucide-react';
import BubbleMenu from './BubbleMenu';
import './workflow.css';

const steps = [
  ['Gather your notes', 'Add a reading or paste a passage you want to remember.'],
  ['Test your memory', 'Answer a recall question before revealing the solution.'],
  ['Plan a review', 'Check your progress and schedule another pass at the tricky parts.'],
];

const benefits = [
  [BookOpen, '7', 'sample lessons', 'Trace graph algorithms step by step without signing in.', '#daf96e'],
  [Video, '2 min', 'lecture segments', 'Check your understanding before the next part plays.', '#a9e4ff'],
  [Timer, '25 min', 'focus sessions', 'Set aside one study block and follow it with a short break.', '#ffce89'],
];

export default function Workflow() {
  return (
    <section className="study-guide" aria-labelledby="workflow-title">
      <div className="guide-panels">
        <div className="guide-placard">
          <span className="eyebrow">HOW PRISM WORKS</span>
          <h2 id="workflow-title">From notes to recall.</h2>
          <ol>
            {steps.map(([title, detail]) => (
              <li key={title}><strong>{title}</strong><p>{detail}</p></li>
            ))}
          </ol>
        </div>
        <BubbleMenu />
      </div>
      <div className="guide-metrics">
        {benefits.map(([Icon, value, label, detail, color]) => (
          <article key={label} style={{ '--accent': color }}>
            <Icon aria-hidden="true" />
            <h3><span>{value}</span> {label}</h3>
            <p>{detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
