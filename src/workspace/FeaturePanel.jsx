import React, { useState, useEffect, useRef } from 'react';

import { studioTools } from '../features/studio/catalog';

import { dashboards, aidLinks, icons, notebookGroups, workspaceGroups } from './navigation';
import { PanelLeft, Search, X } from 'lucide-react';
import './sidebar.css';
import ToolHelp from './ToolHelp';

export const features = {
  ...studioTools,
  overview: 'Notebook dashboard',
  learn: 'Learning path',
  planner: 'Academic planner',
  revision: 'Revision',
  aid: 'AI study aid',
  sources: 'Import sources',
  pdf: 'Document to PDF',
  roadmap: 'Roadmap creator',
  studio: 'Creation studio',
  notes: 'Notetaker',
  timer: 'Study timer',
  classrooms: 'Classrooms & Meet',
  practice: 'Graph diagnostics',
  recall: 'Local recall',
  activity: 'Notebook activity',
};

export default function FeaturePanel({
  active,
  onSelect,
  visit,
  notebook,
  books,
  context,
  setContext,
  busy,
}) {
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 850px)').matches);
  const [collapsed, collapse] = useState(false);
  const [search, filter] = useState('');
  const dialog = useRef(null);
  const current = useRef(null);
  const [shown, show] = useState(false);
  useEffect(() => {
    const media = matchMedia('(max-width: 850px)');
    function update() {
      setMobile(media.matches);
      show(false);
    }
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (mobile && !shown) return;
    const item = current.current;
    if (item && !search) {
      item.closest('details').open = true;
      const list = item.closest('nav');
      const box = item.getBoundingClientRect();
      if (box.bottom > list.getBoundingClientRect().bottom || box.top < list.getBoundingClientRect().top)
        list.scrollTop += box.top - list.getBoundingClientRect().top - 70;
    }
  }, [active, mobile, shown, collapsed, search]);
  function openDrawer() {
    dialog.current.showModal();
    show(true);
  }
  function closeDrawer() {
    dialog.current?.close();
    show(false);
  }
  function choose(key) {
    filter('');
    closeDrawer();
    if (Object.hasOwn(dashboards, key)) visit(key);
    else onSelect(key);
  }
  const groups = notebook
    ? { ...notebookGroups, 'Notebook learning': ['overview', ...notebookGroups['Notebook learning']], ...workspaceGroups }
    : { ...workspaceGroups, ...notebookGroups };
  const matches = Object.entries(groups)
    .map(([name, keys]) => [
      name,
      keys.filter((key) =>
        (dashboards[key]?.[0] || aidLinks[key]?.[0] || features[key])
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
    ])
    .filter(([, keys]) => keys.length);
  const content = (
    <>
      <div className="rail-search">
        <Search size={16} />
        <input
          type="search"
          aria-label="Find a feature"
          placeholder="Find a feature"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
      </div>
      {!notebook && books && (
        <label className="rail-book">
          Notebook tools use
          <select value={context} onChange={(e) => setContext(e.target.value)}>
            <option value="">Personal study desk</option>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <nav id="feature-list" aria-label="Dashboard features">
        {!matches.length && <p>No features found.</p>}
        {matches.map(([name, keys]) => (
          <details key={name + !!search} open aria-label={name}>
            <summary>{name}</summary>
            {keys.map((key) => {
              const [label, Icon] = dashboards[key] || aidLinks[key] || [features[key], icons[key]];
              return (
                <div key={key} className="rail-item">
                  <button
                    type="button"
                    ref={key === active ? current : null}
                    disabled={busy}
                    aria-current={key === active ? 'page' : undefined}
                    onClick={() => choose(key)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    {label}
                  </button>
                  <ToolHelp name={key} label={label} />
                </div>
              );
            })}
          </details>
        ))}
      </nav>
    </>
  );
  return (
    <div className="feature-panel rail">
      <button
        type="button"
        className="feature-toggle"
        aria-controls={mobile ? 'feature-dialog' : 'feature-list'}
        aria-expanded={mobile ? shown : !collapsed}
        onClick={() => (mobile ? openDrawer() : collapse(!collapsed))}
      >
        <PanelLeft size={18} /> Features
      </button>
      {mobile ? (
        <dialog id="feature-dialog" aria-label="Features" ref={dialog} onCancel={() => show(false)}>
          <div className="rail-title">
            Features
            <button aria-label="Close features" onClick={closeDrawer}>
              <X size={20} />
            </button>
          </div>
          {content}
        </dialog>
      ) : (
        !collapsed && content
      )}
    </div>
  );
}
