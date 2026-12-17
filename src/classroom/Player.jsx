import React, { useRef, useState } from 'react';
import { api } from '../workspace/api';
import FocusCheck from './FocusCheck';

export const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export default function Player({ lesson, base, reload }) {
  const video = useRef(null),
    cursor = useRef(lesson.progress.position),
    pending = useRef(false),
    resetDue = useRef(false);
  const [state, save] = useState(lesson.progress),
    [time, setTime] = useState(state.position);
  const [message, say] = useState(''),
    [playing, play] = useState(false),
    [busy, lock] = useState(false),
    [ready, setReady] = useState(false);
  const [choice, choose] = useState(null);
  const { part, position } = state;
  const question = lesson.questions[part],
    end = Math.min((part + 1) * 120, lesson.seconds);
  const quiz = position >= end;
  function pause() {
    video.current?.pause();
    play(false);
  }
  function seek(value) {
    cursor.current = value;
    setTime(value);
    if (video.current) video.current.currentTime = value;
  }
  async function send(action, extra = {}) {
    if (pending.current) {
      if (action === 'restart') resetDue.current = true;
      return;
    }
    pending.current = true;
    lock(true);
    try {
      // The last fraction of a second is rounded up when publishing a recording.
      if (action === 'watch' && extra.position === end && end === lesson.seconds) {
        const remainder = end - video.current.duration;
        if (remainder > 0) await new Promise((resolve) => setTimeout(resolve, remainder * 1000));
        if (!video.current) return;
      }
      const next = await api(base + '/lectures/' + lesson.id + '/progress', 'POST', {
        action,
        part,
        ...extra,
      });
      save(next);
      if (action === 'watch' && next.position === end) reload();
      if (action === 'start') {
        say('');
        seek(next.position);
        await video.current.play();
      }
      if (action === 'answer' || action === 'restart') {
        choose(null);
        seek(next.position);
        say(
          action === 'restart'
            ? 'Segment reset. Press play when ready.'
            : next.passed
              ? 'Correct! Checkpoint saved.'
              : 'Review this part and try again.',
        );
        if (next.passed) reload();
      }
    } catch (err) {
      pause();
      seek(position);
      say(err.message);
    } finally {
      pending.current = false;
      lock(false);
      if (resetDue.current) {
        resetDue.current = false;
        send('restart');
      } else if (action === 'watch' && extra.position < end && cursor.current >= end && video.current) {
        send('watch', { position: end });
      }
    }
  }
  function update() {
    const el = video.current;
    if (!el || !question || quiz || el.seeking) return;
    const current = Math.min(end, el.currentTime);
    if (current + 0.01 < cursor.current) return;
    cursor.current = current;
    setTime(current);
    if (current >= end - 0.03 || el.ended) {
      pause();
      cursor.current = end;
      if (!pending.current) send('watch', { position: end });
    } else if (current - position >= 8 && !pending.current && end - current > 1)
      send('watch', { position: current });
  }
  function restart() {
    pause();
    if (quiz) {
      choose(null);
      say('Quiz restarted. Select an answer when ready.');
    } else send('restart');
  }
  return (
    <div className="class-player">
      <div className="eyebrow">
        {question ? 'PART ' + (part + 1) + ' / ' + lesson.questions.length : 'COMPLETED'}
      </div>
      <p role="status">{message}</p>
      {question ? (
        <>
          <video
            ref={video}
            playsInline
            preload="metadata"
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(e) => e.preventDefault()}
            src={lesson.url}
            onLoadedMetadata={(e) => {
              if (Math.abs(e.target.duration - lesson.seconds) > 1) {
                say('The recording length changed. Contact your teacher.');
                return;
              }
              seek(position);
              setReady(true);
            }}
            onError={() => say('This file could not play. Ask the teacher for a supported video.')}
            onRateChange={(e) => {
              if (e.target.playbackRate !== 1) e.target.playbackRate = 1;
            }}
            onSeeking={(e) => {
              if (Math.abs(e.target.currentTime - cursor.current) > 0.05)
                e.target.currentTime = cursor.current;
            }}
            onTimeUpdate={update}
            onEnded={update}
            onPlay={() => play(true)}
            onPause={() => play(false)}
          />
          <progress value={time} max={lesson.seconds} aria-label="Lecture playback" />
          <div>
            {clock(time)} / {clock(lesson.seconds)} · 1× · Checkpoint at {clock(end)}
          </div>
          {!quiz ? (
            <div className="actions">
              <button
                className="action"
                disabled={!ready || (!playing && busy)}
                onClick={() => {
                  if (!playing) return send('start');
                  pause();
                  if (cursor.current > position) send('watch', { position: cursor.current });
                }}
              >
                {playing ? 'Pause' : 'Play segment'}
              </button>
              <button disabled={busy} onClick={restart}>
                Restart segment
              </button>
            </div>
          ) : (
            <fieldset disabled={busy}>
              <legend>{question.prompt}</legend>
              {question.choices.map((text, i) => (
                <label key={i}>
                  <input type="radio" name={lesson.id} checked={choice === i} onChange={() => choose(i)} />{' '}
                  {text}
                </label>
              ))}
              <button
                className="action"
                disabled={choice === null}
                onClick={() => send('answer', { choice })}
              >
                Check answer
              </button>
              <button onClick={() => send('restart')}>Replay part</button>
            </fieldset>
          )}
          <FocusCheck active={playing || quiz} onReset={restart} />
        </>
      ) : (
        <p>All checkpoints passed. Use revision to review the recording.</p>
      )}
    </div>
  );
}
