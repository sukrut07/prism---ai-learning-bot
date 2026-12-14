import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Link2, RefreshCw, Users, X } from 'lucide-react';
import { api } from './api';
import './sharing.css';

const Board = React.lazy(() => import('../features/studio/Board'));

function Invite({ code, change, busy }) {
  const [notice, setNotice] = useState('');
  const url = new URL('/workspace#join=' + code, window.location.origin);
  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(label + ' copied.');
    } catch {
      setNotice('Select the code or link to copy it manually.');
    }
  }
  return (
    <div className="invite-box">
      <QRCodeSVG value={url.href} size={156} marginSize={4} level="M" title="Scan to join this notebook" />
      <div>
        <strong>Join code</strong>
        <code>{code.match(/.{4}/g).join('-')}</code>
        <div className="actions">
          <button onClick={() => copy(code, 'Code')}><Copy size={15} /> Copy code</button>
          <button onClick={() => copy(url.href, 'Link')}><Link2 size={15} /> Copy link</button>
        </div>
        <a href={url.href} target="_blank" rel="noreferrer">Open join link ↗</a>
        <span role="status">{notice}</span>
      </div>
      {['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && (
        <small>Local preview · The QR link opens on this computer only. For phone scans, open PRISM at an address both devices can reach.</small>
      )}
      <div className="actions">
        <button disabled={busy} onClick={() => {
          if (window.confirm('Replace the code and QR link? Existing members keep access.')) change('/invite', 'POST');
        }}>Replace code</button>
        <button disabled={busy} onClick={() => change('/invite', 'DELETE')}>Disable invite</button>
      </div>
    </div>
  );
}

function MembersDialog({ book, close }) {
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const base = '/notebooks/' + book.id;
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['members', book.id],
    queryFn: () => api(base + '/members'),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 15000,
  });
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  async function change(path, method) {
    setFailure('');
    setPending(true);
    try {
      await api(base + path, method);
      await refetch();
    } catch (e) {
      setFailure(e.message);
    } finally {
      setPending(false);
    }
  }
  const busy = pending || isFetching;
  return (
    <dialog className="notebook-picker members-modal" ref={dialog} aria-labelledby="members-heading" onCancel={close}>
      <div className="sharing-heading">
        <h2 id="members-heading">Notebook members</h2>
        <button aria-label="Close members" onClick={close}><X size={18} /></button>
      </div>
      <strong>{book.title}</strong>
      <p>Anyone with the code or QR link can sign in to read current and future sources, documents, slides, diagrams and roadmaps. Your notes, tasks and progress stay private.</p>
      {(failure || error) && <p role="alert">{failure || error.message}</p>}
      {!data && !error && <p role="status">Loading members…</p>}
      {data && !error && (
        <>
          {data.code
            ? <Invite key={data.code} code={data.code} change={change} busy={busy} />
            : <button className="action" disabled={busy} onClick={() => change('/invite', 'POST')}>Generate code &amp; QR</button>}
          <div className="sharing-heading roster-heading">
            <h3>Members ({data.members.length})</h3>
            <button aria-label="Refresh members" disabled={busy} onClick={() => refetch()}><RefreshCw size={16} /></button>
          </div>
          {data.members.length === 0 && <p>No members yet.</p>}
          {data.members.map(person => (
            <div className="sharing-heading member-row" key={person.id}>
              <span>{person.name} · Viewer</span>
              <button disabled={busy} onClick={() => {
                if (window.confirm('Remove ' + person.name + ' and disable the current invite?')) {
                  change('/members/' + person.id, 'DELETE');
                }
              }}>Remove</button>
            </div>
          ))}
        </>
      )}
      {error && <button onClick={() => refetch()}>Retry</button>}
    </dialog>
  );
}

export function MembersButton({ book }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <button className="secondary" onClick={() => setVisible(true)}><Users size={18} /> Members</button>
      {visible && <MembersDialog book={book} close={() => setVisible(false)} />}
    </>
  );
}

export function SharedNotebook({ id }) {
  const [showBoard, setShowBoard] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const base = '/notebooks/' + id;
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['shared', id],
    queryFn: () => api(base + '/shared'),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
  });
  const [failure, setFailure] = useState('');
  async function leave() {
    if (!window.confirm('Leave this notebook? You will need an active code to join again.')) return;
    try {
      await api(base + '/membership', 'DELETE');
      client.invalidateQueries({ queryKey: ['books'] });
      client.invalidateQueries({ queryKey: ['dashboard'] });
      navigate('/workspace', { replace: true });
    } catch (e) {
      setFailure(e.message);
    }
  }
  if (error) return <p className="notice" role="alert">{error.message} <Link to="/workspace">Study desk</Link></p>;
  if (!data) return <p>Opening shared notebook…</p>;
  return (
    <section className="shared-reader">
      <div className="desk-title notebook-heading">
        <div><p>Shared by {data.owner} · Read only</p><h1>{data.title}</h1></div>
        <div className="actions">
          <button onClick={() => refetch()} disabled={isFetching}>Refresh materials</button>
          <button onClick={leave}>Leave notebook</button>
        </div>
      </div>
      {failure && <p role="alert">{failure}</p>}
      <div className="desk-panel">
        <h2>Study materials</h2>
        <details onToggle={e => setShowBoard(e.currentTarget.open)}><summary>Collaborative whiteboard</summary>
          {showBoard && <React.Suspense fallback="Loading board…"><Board base={base} viewer /></React.Suspense>}
        </details>
        {!data.materials.length && <p>When the owner adds sources or study materials, they’ll appear here.</p>}
        {data.materials.map(item => (
          <details key={item.id}>
            <summary>{item.title} · {item.kind}</summary>
            {item.sections.map((part, i) => (
              <div key={i}><h3>{part.heading}</h3><p>{part.text}</p></div>
            ))}
          </details>
        ))}
      </div>
    </section>
  );
}
