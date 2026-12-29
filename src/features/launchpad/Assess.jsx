import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { hours, toggle } from './launchModel';
import { Pick, Panel } from './Controls';

const levels = ['Foundation', 'Intermediate', 'Advanced'];

export default function Assess({ model, skill, setSkill, run, send, visit, open }) {
  const [task, set] = useState(null);
  const [selected, select] = useState([]);
  const [feedback, tell] = useState('');
  return (
    <>
      <Panel title="Test My Skills">
        <Pick
          title="Assessment skill"
          value={skill}
          options={model.bank}
          set={(k) => {
            setSkill(k);
            set(null);
            tell('');
          }}
        />
        {task ? (
          <>
            <h3>
              {task.applied ? 'Applied scenario' : levels[task.level]} · {task.question}
            </h3>
            {task.applied ? (
              <>
                {task.options.map((option, i) => (
                  <label key={i}>
                    <input
                      type="checkbox"
                      checked={selected.includes(i)}
                      onChange={() => select(toggle(selected, i))}
                    />
                    {option}
                  </label>
                ))}
                <button
                  disabled={!selected.length}
                  onClick={() =>
                    send('/submit', { id: task.id, selected }, (result) => {
                      tell((result.correct ? 'Passed. ' : 'Review. ') + result.feedback);
                      set(null);
                    })
                  }
                >
                  Submit selections
                </button>
              </>
            ) : (
              task.options.map((option, i) => (
                <button
                  key={i}
                  onClick={() =>
                    send('/submit', { id: task.id, choice: i }, (result) => {
                      tell((result.correct ? 'Passed. ' : 'Review. ') + result.feedback);
                      set(null);
                    })
                  }
                >
                  {option}
                </button>
              ))
            )}
          </>
        ) : (
          <button
            className="action"
            onClick={() =>
              send('/assessment', { skill }, (q) => {
                set(q);
                tell('');
              })
            }
          >
            Start assessment
          </button>
        )}
        {!task && (
          <button
            onClick={() =>
              send('/assessment', { skill, applied: true }, (q) => {
                select([]);
                set(q);
                tell('');
              })
            }
          >
            Multiple-select scenario
          </button>
        )}
        <p role="status">{feedback}</p>
        <p>Three levels · server graded · unproctored. Revisit after 24 hours for retention evidence.</p>
        {model.readings.includes(skill) && (
          <button
            onClick={() => run(async () => open((await api('/pathway/academy/' + skill, 'POST')).book))}
          >
            Study {skill} lesson
          </button>
        )}
      </Panel>
      <Panel title="Applied practice">
        <p>Exercise scores require a configured isolated runner.</p>
        <button onClick={() => visit('lab')}>Open CodeLab</button>
        <button onClick={() => visit('interview')}>Technical interview</button>
        <button onClick={() => visit('forge')}>Practical assignment</button>
        <button onClick={() => visit('skills')}>Skill dependency map</button>
      </Panel>
    </>
  );
}
