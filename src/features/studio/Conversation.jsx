import React, { useEffect, useRef, useState } from 'react';
import { ask, Material, Sections, practice, useJob, read, store } from './Common';

function Microphone({ receive, continuous = false }) {
  const active = useRef(null),
    fn = useRef(receive);
  fn.current = receive;
  const [allowed, setAllowed] = useState(false),
    [running, setRunning] = useState(false),
    [message, setMessage] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  function start() {
    if (running) {
      active.current?.stop();
      return;
    }
    const mic = new Recognition();
    active.current = mic;
    mic.continuous = continuous;
    mic.lang = navigator.language;
    mic.interimResults = false;
    mic.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++)
        if (e.results[i].isFinal) fn.current(e.results[i][0].transcript);
    };
    mic.onerror = (e) => setMessage('Speech unavailable (' + e.error + '). Type instead.');
    mic.onend = () => setRunning(false);
    try {
      mic.start();
      setRunning(true);
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  }
  if (!Recognition) return <p>Speech recognition is unavailable here. Type or paste text below.</p>;
  return (
    <div className="study-piece">
      <label>
        <input
          type="checkbox"
          disabled={running}
          checked={allowed}
          onChange={(e) => setAllowed(e.target.checked)}
        />{' '}
        I have permission to transcribe. My browser may send audio to its speech provider.
      </label>
      <button disabled={!allowed} onClick={start}>
        {running ? 'Stop listening' : 'Start microphone'}
      </button>{' '}
      <span role="status">{running ? 'Listening…' : message}</span>
    </div>
  );
}
function Lecture({ base, state, act, busy }) {
  const [rows, setRows] = useState(() => read(state, 'lecture')),
    [cards, setCards] = useState([]),
    [line, setLine] = useState('');
  const job = useJob(),
    start = useRef(Date.now()),
    offset = useRef(rows.at(-1)?.seconds || 0);
  const add = (kind, value, typed = false) => {
    if (!value.trim()) return;
    setRows((prev) => [
      ...prev,
      { kind, value, seconds: offset.current + Math.floor((Date.now() - start.current) / 1000) },
    ]);
    if (typed) setLine('');
  };
  const transcript = rows
    .map(
      (r) =>
        Math.floor(r.seconds / 60) +
        ':' +
        String(r.seconds % 60).padStart(2, '0') +
        ' · ' +
        r.kind +
        ' · ' +
        r.value,
    )
    .join('\n');
  return (
    <>
      <Microphone
        continuous
        receive={(v) => add(/\b(is defined as|means|refers to)\b/i.test(v) ? 'Definition' : 'Transcript', v)}
      />
      <label>
        Lecture note
        <textarea value={line} rows={3} onChange={(e) => setLine(e.target.value)} />
      </label>
      <div className="actions">
        {['Note', 'Definition', 'Doubt'].map((k) => (
          <button key={k} disabled={!line.trim()} onClick={() => add(k, line, true)}>
            {k}
          </button>
        ))}
      </div>
      <p>Time starts when this tool opens. Save before leaving. PRISM stores text only.</p>
      <pre className="transcript">{transcript || 'No notes yet.'}</pre>
      <div className="actions">
        <button
          className="action"
          disabled={busy || !rows.length || JSON.stringify(rows).length > 24000}
          onClick={() => store(act, 'lecture', rows)}
        >
          {JSON.stringify(read(state, 'lecture')) === JSON.stringify(rows) && rows.length
            ? 'Saved'
            : 'Save lecture'}
        </button>
        <button
          disabled={!rows.length}
          onClick={() => setCards(practice(rows.map((r) => r.value).join('\n')))}
        >
          Quick quiz
        </button>
        <button
          disabled={!rows.length || job.pending}
          onClick={() => job.run(async () => setCards(await ask(base, 'Lecture quiz', transcript)))}
        >
          Send to Gemini for quiz
        </button>
        <button
          disabled={!rows.length}
          onClick={() => {
            if (window.confirm('Clear the current transcript and its saved copy?')) {
              setRows([]);
              store(act, 'lecture', []);
              start.current = Date.now();
              offset.current = 0;
              setCards([]);
            }
          }}
        >
          Clear
        </button>
      </div>
      {JSON.stringify(rows).length > 24000 && (
        <p role="alert">Lecture exceeds the notebook limit. Copy the transcript before clearing.</p>
      )}
      <h3>Review next</h3>
      {rows
        .filter((r) => r.kind === 'Doubt')
        .map((r, i) => (
          <p key={i}>{r.value}</p>
        ))}
      {job.feedback}
      <Sections cards={cards} />
    </>
  );
}
function Viva({ base, book }) {
  const [topic, setTopic] = useState('My capstone project'),
    [type, setType] = useState('Project review'),
    [notes, setNotes] = useState(''),
    [answer, setAnswer] = useState(''),
    [history, setHistory] = useState([]),
    [ai, setAI] = useState(false);
  const question =
    history.at(-1)?.answer ||
    {
      Viva: 'Explain the main idea and give an example of ',
      'Project review': 'What problem does your project solve, and how did you measure success in ',
      Interview: 'Which design trade-off matters most in ',
    }[type] +
      topic +
      '?';
  const job = useJob();
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  async function submit() {
    const response = answer.trim();
    job.run(async () => {
      const terms = [...new Set(notes.toLowerCase().match(/[a-z]{5,}/g) || [])].slice(0, 10);
      const missed = terms.filter((t) => !response.toLowerCase().includes(t));
      const card = ai
        ? (
            await ask(
              base,
              'Viva',
              JSON.stringify({ topic, type, notes, history: history.slice(-3), question, response }),
            )
          )[0]
        : {
            text:
              (terms.length
                ? 'Reference terms covered · ' + (terms.length - missed.length) + ' / ' + terms.length + '. '
                : '') +
              'Local cue only. Verify correctness yourself. ' +
              (response.split(/\s+/).length < 18
                ? 'Try adding a worked example.'
                : 'Support the claim with a measurement or counterexample.'),
            answer: missed.length
              ? 'How does ' + missed[0] + ' relate to ' + topic + '?'
              : 'What would change if the assumption behind “' + response.slice(0, 70) + '” failed?',
          };
      setHistory([...history, { ...card, question, response }]);
      setAnswer('');
    });
  }
  return (
    <>
      <label>
        Interview format
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setHistory([]);
          }}
        >
          {['Project review', 'Viva', 'Interview'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Topic or project
        <input
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setHistory([]);
          }}
        />
      </label>
      <Material {...{ base, book }} onText={setNotes} />
      <label>
        Reference notes
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {history.map((h, i) => (
        <details key={i}>
          <summary>{h.question}</summary>
          <p>{h.response}</p>
          <p>{h.text}</p>
        </details>
      ))}
      {history.length > 0 && <p role="status">{history.at(-1).text}</p>}
      <div className="studio-banner">{question}</div>
      {window.speechSynthesis && (
        <button
          onClick={() => {
            speechSynthesis.cancel();
            speechSynthesis.speak(new SpeechSynthesisUtterance(question));
          }}
        >
          Read question aloud
        </button>
      )}
      <Microphone receive={(v) => setAnswer((old) => old + ' ' + v)} />
      <label>
        Your response
        <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={ai} onChange={(e) => setAI(e.target.checked)} /> Send notes and
        answers to Gemini for evaluation
      </label>
      <div className="actions">
        <button className="action" disabled={job.pending || !answer.trim()} onClick={submit}>
          Evaluate & follow up
        </button>
        <button
          onClick={() => {
            setHistory([]);
            setAnswer('');
          }}
        >
          Start over
        </button>
      </div>
      {job.feedback}
    </>
  );
}
function transformDijkstra(difficulty) {
  const x = { Introductory: 1, Standard: 2, Advanced: 11 }[difficulty],
    y = x + 1,
    z = x + y + 2;
  return [
    [
      'Numerical',
      'A–B = ' + z + ', A–C = ' + x + ', C–B = ' + y + '. Find the shortest distance from A to B.',
      String(x + y) + ' via C.',
    ],
    [
      'MCQ',
      'Which node is settled next? 1. Most edges  2. Minimum tentative distance  3. Last discovered',
      '2. The cheapest unsettled distance.',
    ],
    [
      'Coding',
      'Write a relaxation step for u → v with cost w.',
      'If dist[u] + w < dist[v], update dist[v] and its predecessor and push the new distance.',
    ],
    [
      'Viva',
      'Why is a settled node final?',
      'With nonnegative costs, going through a farther unsettled node cannot improve it.',
    ],
    [
      'Case study',
      'A routing service offers negative rebates. Can you use Dijkstra unchanged?',
      'No guarantee. Use an algorithm that supports negative edges, checking for negative cycles.',
    ],
    ['Fill in the blank', 'Initialize the source distance to ____ and the others to infinity.', 'Zero.'],
    [
      'Assertion and reason',
      'Dijkstra works on unweighted graphs because unit costs are nonnegative. Evaluate both parts.',
      'Both true, and the reason explains correctness. BFS is simpler here.',
    ],
    [
      'Application',
      'Which weight models a fastest commute?',
      'Nonnegative travel time rather than distance.',
    ],
    [
      'Challenge',
      'Explain why a heap implementation can skip outdated queue entries.',
      'A smaller stored distance already supersedes that entry.',
    ],
  ].map(([heading, text, answer]) => ({ heading, text, answer }));
}
function Dialogue({ active, base, book, act, state, initial, busy }) {
  const council = active === 'council',
    mode = council ? 'Council' : 'Question transformer';
  const [prompt, setPrompt] = useState(
      initial.prompt ||
        (council
          ? 'When should I choose a neural network over linear regression?'
          : 'Explain Dijkstra’s algorithm.'),
    ),
    [difficulty, setDifficulty] = useState('Standard'),
    [cards, setCards] = useState([]),
    [roles, setRoles] = useState(['Professor', 'Critic', 'Examiner']),
    [turn, setTurn] = useState(0);
  const job = useJob();
  function show(list) {
    setCards(list);
    setTurn((n) => n + 1);
  }
  function local() {
    if (/dijkstra/i.test(prompt)) return show(transformDijkstra(difficulty));
    const tasks = [
      'Identify and calculate a measurable quantity. State all assumptions.',
      'Write three plausible answers. Defend one and reject the other two.',
      'Express the solution as pseudocode and test an edge case.',
      'Explain the core idea aloud without notes.',
      'Apply the idea to a classroom decision. What changes?',
      'State an assertion, a reason and whether the reason explains the assertion.',
      'Choose a real application. Describe the inputs, constraints and expected result.',
      'Find a counterexample where the usual approach fails. Propose a repair.',
    ];
    show([
      ...practice(prompt),
      ...tasks.map((text, i) => ({
        heading: [
          'Numerical',
          'MCQ',
          'Coding',
          'Viva',
          'Case study',
          'Assertion and reason',
          'Application',
          'Challenge',
        ][i],
        text:
          difficulty +
          ' · ' +
          prompt +
          '\n' +
          text +
          {
            Introductory: ' Use one concrete example.',
            Standard: ' Explain each step.',
            Advanced: ' Compare two methods and defend your choice.',
          }[difficulty],
      })),
    ]);
  }
  return (
    <>
      <Material {...{ base, book }} onText={setPrompt} />
      <label>
        {council ? 'Debate topic and evidence' : 'Original question'}
        <textarea rows={4} maxLength={24000} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>
      {council ? (
        <div className="actions">
          {['Professor', 'Practitioner', 'Critic', 'Researcher', 'Examiner', 'Mentor'].map((r) => (
            <button
              key={r}
              aria-pressed={roles.includes(r)}
              onClick={() => setRoles(roles.includes(r) ? roles.filter((v) => v !== r) : [...roles, r])}
            >
              {r}
            </button>
          ))}
        </div>
      ) : (
        <label>
          Difficulty
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            {['Introductory', 'Standard', 'Advanced'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      )}
      <p>
        {council
          ? 'Select at least two perspectives. One model produces the panel in a single request.'
          : 'Local practice includes a worked Dijkstra set or self-study prompts. Gemini generates tailored solutions.'}
      </p>
      <div className="actions">
        {!council && (
          <button className="secondary" disabled={!prompt.trim()} onClick={local}>
            Local practice
          </button>
        )}
        <button
          className="action"
          disabled={!prompt.trim() || job.pending || roles.length < 2}
          onClick={() => job.run(async () => show(await ask(base, mode, difficulty + ' · ' + prompt, roles)))}
        >
          Send to Gemini
        </button>
        {!!cards.length && (
          <button
            disabled={busy || JSON.stringify(cards).length > 24000}
            onClick={() => store(act, active, cards)}
          >
            Save set
          </button>
        )}
        {!!read(state, active).length && (
          <button onClick={() => show(read(state, active))}>Open saved set</button>
        )}
      </div>
      {job.feedback}
      <Sections key={turn} cards={cards} />
    </>
  );
}
export default function Conversation(props) {
  return props.active === 'lecture' ? (
    <Lecture {...props} />
  ) : props.active === 'viva' ? (
    <Viva {...props} />
  ) : (
    <Dialogue {...props} />
  );
}
