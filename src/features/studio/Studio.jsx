import React, { lazy, Suspense } from 'react';
import { studioTools } from './catalog';
import { Compiler, Cortex } from './Compiler';
import './studio.css';
const Board = lazy(() => import('./Board'));
const Playgrounds = lazy(() => import('./Playgrounds'));
const Conversation = lazy(() => import('./Conversation'));
const Research = lazy(() => import('./Research'));
const Academic = lazy(() => import('./Academic'));
const Code = lazy(() => import('./Code'));
const views = {
  semester: Academic,
  research: Research,
  codework: Code,
  compiler: Compiler,
  cortex: Cortex,
  board: Board,
  playground: Playgrounds,
};
export default function Studio(props) {
  const View = views[props.active] || Conversation;
  return (
    <section className="studio desk-panel">
      <h2>{studioTools[props.active]}</h2>
      <Suspense fallback={<p>Opening tool…</p>}>
        <View key={props.active} {...props} />
      </Suspense>
    </section>
  );
}
