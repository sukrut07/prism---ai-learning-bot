import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { summary } from './launchModel';
import { Pick } from './Controls';

export default function Coach({ index = -1, model, run }) {
  const [provider, setProvider] = useState('offline');
  const [result, set] = useState(null);
  const [response, write] = useState('');
  const [challenge, flag] = useState(false);
  const project = index >= 0;
  return (
    <details>
      <summary>{project ? 'Practice a project defense' : 'Résumé coaching'}</summary>
      <Pick
        title="Feedback method"
        options={['offline', 'ollama', 'groq']}
        value={provider}
        set={setProvider}
      />
      <p>
        {provider === 'groq'
          ? 'Sends the saved project and response or job description, skill names and project titles to Groq.'
          : 'Local feedback stays on this server.'}{' '}
        Formative only. No proficiency credit.
      </p>
      {result && (
        <>
          <b>{result.source}</b>
          <p>{result.advice}</p>
          {project && (
            <label>
              Explain the decision, test and measured outcome
              <textarea value={response} onChange={(e) => write(e.target.value)} />
            </label>
          )}
          <button onClick={() => flag(true)}>Challenge feedback</button>
          {challenge && (
            <p>
              Feedback excluded from evidence. Compare the response to your decision rationale, test and
              measured result. Edit and request another review.
            </p>
          )}
        </>
      )}
      <button
        onClick={() =>
          run(async () => {
            set(
              await api('/launchpad/coach', 'POST', {
                revision: model.revision,
                project: index,
                provider,
                response,
                prompt: result?.advice.slice(0, 180) || '',
              }),
            );
            flag(false);
          })
        }
      >
        {project ? (result ? 'Review and follow up' : 'Ask a defense question') : 'Review job fit'}
      </button>
    </details>
  );
}
