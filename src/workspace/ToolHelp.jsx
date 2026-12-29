import React, { useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';

const tips = {
  home: 'See a snapshot of your learning. Resume your latest lesson or use a shortcut to start a new activity.',
  library: 'Organize your notebooks. Search by title, pin favorites or restore archived work.',
  briefing: 'Find what needs attention. Open a due review, assignment or suggested resource.',
  recent: 'Revisit your latest creations. Select an item to open it in its source notebook.',
  start: 'Build a study plan or ask a question. Choose a task, add a topic and set your time budget.',
  academy: 'Study a guided course. Open a sample, explore a simulation and test what you learned.',
  skills: 'Find the next skill to practise. Choose a role, select a node and answer a short check.',
  tutor: 'Get help from Groq or search readings locally. Pick a mode and preview your sources before asking.',
  generate:
    'Turn reading material into lessons and study aids. Paste two substantial sentences or select a notebook.',
  lab: 'Practise Python or computer science. Choose a challenge, write a solution and submit to the configured isolated runner.',
  intelligence:
    'Explore code dependencies and possible improvements. Import a public GitHub repository or try the sample, then answer Code Defense questions.',
  forge:
    'Build a project around a skill gap. Describe your domain, generate a plan and schedule the milestones.',
  interview:
    'Prepare for technical interviews. Pick a topic, answer a practice question and review the explanation.',
  launchpad: 'Check your skills, prepare a résumé, and preview the evidence you choose to share with recruiters.',
  career:
    'Run a mock interview and get a recovery plan. Answer the role questions and describe a project decision.',
  passport:
    'Review skill evidence and share a revocable résumé. Choose what to show, create a QR code or scan one.',
  daily: 'Plan your week. Choose a date to add, edit or complete a task in a notebook.',
  analytics: 'Compare study activity across weeks. Switch metrics or select a chart point to open its date.',
  focus:
    'Track time against a daily goal. Edit the target in minutes and open the timer for a study session.',
  heatmap:
    'Spot patterns in your last 13 weeks. Hover over a day for details or select it to open the planner.',
  badges: 'See progress toward milestones. Select a badge to reveal its requirement and your current count.',
  learn:
    'Follow the lessons in this notebook. Select a concept, review the example and complete its independent check.',
  aid: 'Work with a notebook source or question. Choose an AI tool, enter your prompt and review the resulting entry.',
  practice: 'Test graph reasoning. Generate a problem, enter your answer and review the correction.',
  revision:
    'Revisit saved study material. Filter entries by title and work through the available review prompts.',
  overview: 'Review this notebook’s roadmap, lessons, sources and open tasks.',
  roadmap: 'Map a goal into steps. Enter topics in order, create your roadmap and mark milestones complete.',
  compiler:
    'Create a private course. Choose a topic, duration and source material, then compile the notebook.',
  cortex:
    'Check your course progress. Open a compiled course, try a daily quest or submit the final assessment.',
  board: 'Sketch an idea on the shared whiteboard. Choose a drawing tool and add marks to the board.',
  playground:
    'Experiment with algorithms and models. Pick a simulation, adjust its inputs and compare the results.',
  transform: 'Practise a question in another form. Enter the original and choose a transformation.',
  lecture: 'Organize lecture material. Add your notes, tag key points and save the lecture for review.',
  viva: 'Rehearse an oral exam. Choose a topic, try a question and explain your reasoning.',
  council: 'Compare perspectives on a problem. Enter a topic and choose the roles that should discuss it.',
  research:
    'Investigate a research idea. Add a claim or paper excerpt and compare methods or log an experiment.',
  codework: 'Inspect code and practise queries. Choose a workshop, add your input and review the output.',
  semester: 'Manage academic records. Add subjects, track grades and store documents in the vault.',
  sources:
    'Add material for later study. Upload a document or use quick capture, then inspect its extracted text.',
  pdf: 'Create a portable document. Choose a source and export it as a PDF.',
  studio:
    'Make reusable learning materials. Choose a source and format, create a draft and edit it before exporting.',
  activity: 'Find previous work in this notebook. Filter by title and expand a result to inspect it.',
  notes: 'Write and organize notes. Create a title, add tags and save the text before leaving.',
  planner:
    'Track academic deadlines. Choose a task type and date, then mark the item complete when finished.',
  timer: 'Log a study session. Pick a timer mode, start it and pause to record focus time.',
  classrooms: 'Coordinate a class. Create or join a room to access assignments and meeting links.',
  recall:
    'Practise flashcards stored in this browser. Reveal each answer and rate how well you remembered it.',
  'aid-canvas':
    'Create a study resource in the background. Describe what you need and follow the job status.',
  'aid-passages':
    'Search this notebook without a model. Enter a keyword or question, then follow a source reference.',
  'aid-tutor': 'Ask Gemini for an explanation. Enter a question and choose whether to use notebook evidence.',
  'aid-roadmap':
    'Break a subject into daily steps. Describe your learning goal and choose the number of days.',
  'aid-papers':
    'Search academic publications. Enter research keywords and inspect the returned paper references.',
  'aid-videos': 'Find explanatory videos. Enter a specific topic to search the configured video provider.',
  'aid-math':
    'Evaluate a numerical expression. Enter arithmetic such as (18 + 6) / 3 and calculate the result.',
  'aid-dataset':
    'Summarize a table. Paste comma-separated rows with column headers and inspect the column statistics.',
  'aid-diagnostics': 'Find Python syntax mistakes. Paste a snippet and check it without running the program.',
  'aid-execute':
    'Run a program in the isolated runner. Choose a language, add code and optional standard input, then inspect the result.',
};

export default function ToolHelp({ name, label }) {
  const id = useId(),
    tip = useRef(null);
  const [visible, set] = useState(false);
  function hide() {
    tip.current?.hidePopover?.();
    set(false);
  }
  function reveal(event) {
    const anchor = event.currentTarget.getBoundingClientRect(),
      box = tip.current;
    box.showPopover?.();
    const width = box.offsetWidth,
      height = box.offsetHeight;
    const left =
      anchor.right + width + 20 < innerWidth ? anchor.right + 8 : Math.max(10, innerWidth - width - 10);
    const top = anchor.bottom + height + 12 < innerHeight ? anchor.bottom + 4 : anchor.top - height - 4;
    box.style.left = left + 'px';
    box.style.top = Math.max(8, top) + 'px';
    set(true);
  }
  return (
    <>
      <button
        className="tool-help"
        type="button"
        aria-label={'About ' + label}
        aria-describedby={id}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') reveal(e);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') hide();
        }}
        onFocus={reveal}
        onClick={reveal}
        onBlur={hide}
        onKeyDown={(e) => {
          if (visible && e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            hide();
          }
        }}
      >
        <Info size={16} aria-hidden="true" />
      </button>
      <div ref={tip} id={id} role="tooltip" popover="auto" className="tool-tip">
        <strong>{label}</strong>
        {tips[name]}
      </div>
    </>
  );
}
