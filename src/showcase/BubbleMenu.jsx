import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';

// Inline adaptation of the React Bits BubbleMenu. CSS handles the stagger and reduced motion.
const items = [
  ['lessons', '/sample', -8, '#94caff'],
  ['notes', '/local/library', 8, '#91efbd'],
  ['practice', '/local/practice', -6, '#ffce7d'],
  ['progress', '/local/progress', 7, '#ff998d'],
  ['planner', '/workspace?view=daily', -8, '#c2acff'],
];

export default function BubbleMenu() {
  const [open, setOpen] = useState(true);
  const toggle = useRef(null);
  const links = useRef(null);
  useEffect(() => {
    const panel = links.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        panel.classList.add('revealed');
        observer.disconnect();
      }
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="bubble-access" aria-label="Quick access" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        toggle.current.focus();
      }
    }}>
      <div className="bubble-heading">
        <span><img src="/prism.svg" width="22" alt="" /> Quick access</span>
        <button ref={toggle} type="button" aria-controls="bubble-links" aria-expanded={open}
          aria-label="Toggle quick access" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {!open && <button type="button" className="bubble-reopen" onClick={() => {
        setOpen(true);
        toggle.current.focus();
      }}>
        <img src="/prism.svg" width="110" alt="" />
        Show shortcuts
      </button>}
      <div ref={links} id="bubble-links" hidden={!open}>
        {items.map(([label, href, angle, color], i) => (
          <Link key={href} to={href} style={{ '--angle': angle + 'deg', '--bubble': color, '--step': i }}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
