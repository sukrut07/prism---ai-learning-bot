import React, { useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { features } from './FeaturePanel';
import { workspaceGroups, notebookGroups, dashboards, aidLinks } from './navigation';
import Folder from './Folder';
import './card-nav.css';

const groups = [
  ['Study', 'Start here or pick up a lesson.', ['Workspace', 'Learning']],
  ['Build', 'Practise and share your work.', ['Code & career', 'Productivity']],
  ['Notebook', 'Open tools in your current notebook.', Object.keys(notebookGroups)],
];
const catalog = { ...workspaceGroups, ...notebookGroups };
const colors = ['#bda7fc', '#dbfa6a', '#ffbc7a'];

function StaggeredMenu({ choose }) {
  return (
    <nav className="staggered-menu" aria-label="Workspace shortcuts">
      {groups.map(([title, hint, names], i) => (
        <section key={title} style={{ '--i': i, '--tone': colors[i] }}>
          <small>0{i + 1} / PRISM</small>
          <h3>{title}</h3>
          <p>{hint}</p>
          {names.map((name) => (
            <Folder
              key={name}
              label={name}
              color={colors[(i + 1) % 3]}
              items={catalog[name].map((key) => ({
                key,
                label: dashboards[key]?.[0] || aidLinks[key]?.[0] || features[key],
              }))}
              onItemClick={(item) => choose(item.key)}
            />
          ))}
        </section>
      ))}
    </nav>
  );
}

export default function CardNav({ visit, onTool }) {
  const menu = useRef(null),
    [shown, show] = useState(false);
  function choose(key) {
    menu.current.close();
    if (Object.hasOwn(dashboards, key)) visit(key);
    else onTool(key);
  }
  return (
    <>
      <button
        className="open-tools"
        aria-label="Menu"
        aria-controls="card-menu"
        aria-expanded={shown}
        onClick={() => {
          menu.current.showModal();
          show(true);
        }}
      >
        <Menu size={18} />
        <span>Menu</span>
      </button>
      <dialog
        id="card-menu"
        ref={menu}
        aria-label="PRISM menu"
        onClose={() => show(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) menu.current.close();
        }}
      >
        <div className="menu-wrap">
          <div className="menu-top">
            <img src="/prism.svg" width="32" alt="PRISM" />
            <strong>Quick links</strong>
            <button onClick={() => choose('classrooms')}>Classrooms ↗</button>
            <button aria-label="Close menu" onClick={() => menu.current.close()}>
              <X size={18} />
            </button>
          </div>
          <StaggeredMenu choose={choose} />
        </div>
      </dialog>
    </>
  );
}
