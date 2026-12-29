import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import StaggeredMenu from '../shared/staggered-menu/StaggeredMenu';
import { features } from './FeaturePanel';
import { workspaceGroups, notebookGroups, dashboards, aidLinks } from './navigation';
import './workspace-menu.css';

const catalog = { ...workspaceGroups, ...notebookGroups };
const items = Object.entries(catalog).map(([label, keys]) => ({
  label,
  tools: keys.map(key => ({ key, label: dashboards[key]?.[0] || aidLinks[key]?.[0] || features[key] })),
}));

items.splice(3, 0,
  { label: 'Portfolio', tools: [
    { key: 'lp-portfolio', label: 'My Portfolio' },
    { key: 'lp-projects', label: 'Project Showcase' },
    { key: 'lp-passport', label: 'Skill Passport' },
  ] },
  { label: 'Résumé', tools: [
    { key: 'lp-resume', label: 'Resume Builder' },
    { key: 'lp-experience', label: 'Learning Experience' },
    { key: 'lp-plan', label: 'Placement Preparation' },
  ] },
);

export default function WorkspaceMenu({ visit, onTool, context }) {
  const navigate = useNavigate();
  function choose(key) {
    if (key.startsWith('lp-')) {
      const next = new URLSearchParams({ view: 'launchpad', tab: key.slice(3) });
      if (context) next.set('context', context);
      navigate('/workspace?' + next);
    } else if (Object.hasOwn(dashboards, key)) visit(key);
    else onTool(key);
  }
  return createPortal(
    <StaggeredMenu
      isFixed
      position="left"
      className="prism-menu"
      items={items}
      onSelect={choose}
      socialItems={[{ label: 'GitHub', link: 'https://github.com/sukrut07/prism---ai-learning-bot' }]}
      menuButtonColor="#fff"
      openMenuButtonColor="#18181b"
    />,
    document.body,
  );
}
