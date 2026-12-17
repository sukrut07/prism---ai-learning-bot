import React, { useEffect, useRef, useState } from 'react';

export default function Microphone({ receive, continuous = false }) {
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
      <button type="button" disabled={!allowed} onClick={start}>
        {running ? 'Stop listening' : 'Start microphone'}
      </button>{' '}
      <span role="status">{running ? 'Listening…' : message}</span>
    </div>
  );
}
