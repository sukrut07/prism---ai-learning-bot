import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, BookOpen, ChartNoAxesColumn, ChevronDown, Grid2X2,
  Layers, Menu, NotebookPen, Search, X, Zap,
} from 'lucide-react';
import { ThemeSwitch } from '../shared/Theme';
import './landing-header.css';

const sample = { to: '/sample', label: 'Explore sample notebook', icon: BookOpen, hint: 'Graph Algorithms' };
const workspace = { to: '/workspace', label: 'Workspace', icon: ArrowUpRight, hint: 'Notebooks and study tools' };
const recall = [
  { to: '/local/library', label: 'Note library', icon: NotebookPen, hint: 'Manage local study sets' },
  { to: '/local/practice', label: 'Practice', icon: Zap, hint: 'Review flashcards' },
  { to: '/local/progress', label: 'Progress', icon: ChartNoAxesColumn, hint: 'See your recall ratings' },
];
const destinations = [sample, workspace, ...recall];

function Destination({ item: { to, label, icon: Icon, hint } }) {
  return (
    <Link className="jump-link" to={to}>
      <Icon size={19} aria-hidden="true" />
      <span>{label}<small>{hint}</small></span>
    </Link>
  );
}

function QuickFind({ dialog }) {
  const [query, setQuery] = useState('');
  const matches = destinations.filter(({ label, hint }) =>
    (label + ' ' + hint).toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <dialog className="quick-find" ref={dialog} aria-label="Quick find"
      onClose={() => setQuery('')}
      onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
      <div>
        <div className="find-field">
          <Search size={20} aria-hidden="true" />
          <input type="text" inputMode="search" aria-label="Find a page" placeholder="Find a page…"
            value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                dialog.current.querySelector('a')?.click();
              }
            }} />
          <button aria-label="Close quick find" onClick={() => dialog.current.close()}>
            <X size={20} />
          </button>
        </div>
        <div className="find-results">
          {matches.map(item => <Destination key={item.to} item={item} />)}
          {!matches.length && <p role="status">No pages found. Try “practice” or “workspace”.</p>}
        </div>
      </div>
    </dialog>
  );
}

export default function LandingHeader({ grid, toggleGrid }) {
  const [menu, setMenu] = useState(null);
  const dialog = useRef(null);
  const find = useRef(null);
  const header = useRef(null);

  function showFind() {
    setMenu(null);
    find.current.focus({ preventScroll: true });
    dialog.current.showModal();
  }

  useEffect(() => {
    function dismiss(event) {
      if (!menu) return;
      const controls = menu === 'mobile' ? '.mobile-trigger, .mobile-links' : '.recall-links';
      if (!event.target.closest(controls)) setMenu(null);
    }
    function keydown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current.open) dialog.current.close();
        else showFind();
      }
      if (event.key === 'Escape' && menu) {
        header.current.querySelector('[aria-expanded="true"]')?.focus();
        setMenu(null);
      }
    }
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [menu]);

  const gridLabel = grid ? 'Hide background grid' : 'Show background grid';
  return (
    <header className="home-bar" ref={header}>
      <Link to="/" className="brand" onClick={() => setMenu(null)}>
        <img src="/prism.svg" alt="" />prism.
      </Link>
      <nav className="home-links" aria-label="Study pages">
        <Link to={sample.to}><BookOpen size={18} />{sample.label}</Link>
        <div className="recall-links">
          <button aria-expanded={menu === 'recall'} aria-controls="recall-list"
            onClick={() => setMenu(menu === 'recall' ? null : 'recall')}>
            <Layers size={18} />Local recall<ChevronDown size={15} />
          </button>
          <div id="recall-list" hidden={menu !== 'recall'} className="page-list">
            {recall.map(item => <Destination item={item} key={item.to} />)}
          </div>
        </div>
      </nav>
      <div className="bar-tools">
        <button className="open-find" ref={find} aria-label="Quick find" aria-haspopup="dialog"
          aria-keyshortcuts="Control+k Meta+k" title="Quick find (Ctrl or ⌘ K)" onClick={showFind}>
          <Search size={19} /><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <button className="grid-switch" title={gridLabel} aria-label={gridLabel}
          onClick={() => { setMenu(null); toggleGrid(); }}>
          <Grid2X2 size={18} />
        </button>
        <ThemeSwitch />
      </div>
      <Link className="workspace-action" to={workspace.to}>Workspace <ArrowUpRight size={18} /></Link>
      <button className="mobile-trigger" aria-label="Study menu" aria-controls="study-menu"
        aria-expanded={menu === 'mobile'} onClick={() => setMenu(menu === 'mobile' ? null : 'mobile')}>
        {menu === 'mobile' ? <X size={21} /> : <Menu size={21} />}
      </button>
      <nav className="mobile-links page-list" id="study-menu" aria-label="Study pages" hidden={menu !== 'mobile'}>
        {destinations.map(item => <Destination key={item.to} item={item} />)}
      </nav>
      <QuickFind dialog={dialog} />
    </header>
  );
}
