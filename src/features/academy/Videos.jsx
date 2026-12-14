import React, { useState } from 'react';
import { api } from '../../workspace/api';

export default function Videos({ state, lesson, base, act }) {
  const [video, setVideo] = useState(null),
    [error, setError] = useState('');
  const [results, setResults] = useState([]),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState('');
  const curated = state.path.resources.filter((r) => r.concepts.includes(lesson.id));
  async function search(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const params = new URLSearchParams(new FormData(e.currentTarget));
    params.set('topic', state.path.subject + ' ' + lesson.title);
    if (e.nativeEvent.submitter?.value === 'next') params.set('page', page);
    try {
      const data = await api(base + '/videos?' + params);
      setResults(data.links);
      setPage(data.next);
      if (!data.links.length) setError('No matching videos.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const saved = state.saved || {};
  const links = [...curated, ...results];
  return (
    <>
      {state.path.compiled && <p><a href={'https://www.youtube.com/results?search_query='+encodeURIComponent(state.path.subject+' '+lesson.title)} target="_blank" rel="noreferrer">Find videos for this lesson ↗</a></p>}
      {curated.length > 0 && (
        <p>Follow the weighted graph example to see how {lesson.title} connects to shortest paths.</p>
      )}
      {act && (
        <form onSubmit={search}>
          <div className="fields">
            <label>
              Language
              <input name="language" defaultValue="English" />
            </label>
            <label>
              Level
              <select name="level">
                <option>Beginner</option>
                <option>Advanced</option>
              </select>
            </label>
            <label>
              Time
              <select name="duration">
                <option value="any">Any</option>
                <option value="short">Under 4 min</option>
                <option value="medium">4–20 min</option>
                <option value="long">Over 20 min</option>
              </select>
            </label>
          </div>
          <button disabled={busy}>Search YouTube</button>
          {page && (
            <button value="next" disabled={busy}>
              Next results
            </button>
          )}
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {links.map((r) => {
        const id = new URL(r.url).searchParams.get('v');
        return (
          <div className="resource" key={r.url + r.checked}>
            <small>
              {r.checked
                ? 'Curated · checked ' + r.checked
                : [r.channel, r.duration, r.published?.slice(0, 10)].join(' · ')}
            </small>
            <p>
              {r.available === false ? (
                r.title + ' · unavailable'
              ) : (
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.title} ↗
                </a>
              )}
            </p>
            {id && (
              <div className="actions">
                {r.embeddable !== false && (
                  <button onClick={() => setVideo(video === id ? null : id)}>
                    {video === id ? 'Close player' : 'Watch here'}
                  </button>
                )}
                {act && (
                  <button
                    onClick={() =>
                      act({ action: 'save', key: 'watch-' + id, value: saved['watch-' + id] ? '' : r.title })
                    }
                  >
                    {saved['watch-' + id] ? 'Remove from playlist' : 'Watch later'}
                  </button>
                )}
              </div>
            )}
            {video === id && (
              <>
                <iframe
                  title={r.title}
                  src={'https://www.youtube-nocookie.com/embed/' + id}
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                />
                {act && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act({ action: 'save', key: 'video-' + id, value: new FormData(e.target).get('notes') });
                    }}
                  >
                    <label>
                      Video notes and timestamps
                      <textarea name="notes" defaultValue={saved['video-' + id]} />
                    </label>
                    <button>Save notes</button>{' '}
                    <button
                      type="button"
                      onClick={() => act({ action: 'save', key: 'review-' + id, value: 'Reviewed' })}
                    >
                      {saved['review-' + id] || 'Mark video reviewed'}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        );
      })}
      {Object.entries(saved)
        .filter(([key, value]) => key.startsWith('watch-') && value)
        .map(([key, value]) => (
          <p key={key}>
            <a href={'https://www.youtube.com/watch?v=' + key.slice(6)} target="_blank" rel="noreferrer">
              Watch later · {value}
            </a>
          </p>
        ))}
    </>
  );
}
