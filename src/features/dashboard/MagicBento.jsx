import React, { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import './magic-bento.css';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function localPoint(tile, x, y) {
  const box = tile.getBoundingClientRect();
  return [x - box.left, y - box.top];
}

function illuminate(grid, x, y, reach) {
  const tiles = Array.from(grid.children);
  // Batch layout reads before painting only the covers within the spotlight.
  const boxes = tiles.map((tile) => tile.getBoundingClientRect());
  tiles.forEach((tile, i) => {
    const box = boxes[i];
    if (x < box.left - reach || x > box.right + reach || y < box.top - reach || y > box.bottom + reach) {
      delete tile.dataset.near;
      return;
    }
    tile.style.setProperty('--bx', x - box.left + 'px');
    tile.style.setProperty('--by', y - box.top + 'px');
    tile.dataset.near = 'true';
  });
  grid.dataset.lit = 'true';
}

function pulse(event) {
  if (reduced() || event.button !== 0) return;
  const tile = event.target.closest('.magic-grid > *');
  if (!tile) return;
  const [x, y] =
    event.type === 'click'
      ? [tile.clientWidth / 2, tile.clientHeight / 2]
      : localPoint(tile, event.clientX, event.clientY);
  tile.style.setProperty('--px', x + 'px');
  tile.style.setProperty('--py', y + 'px');
  tile
    .getAnimations()
    .filter((a) => a.animationName === 'ink-pulse')
    .forEach((a) => {
      a.currentTime = 0;
    });
  tile.classList.add('pulsing');
}

export default function MagicBento({
  children,
  label,
  columns = 4,
  rowHeight = 200,
  gap = 12,
  radius = 20,
  enableBorderGlow = true,
  enableSpotlight = true,
  spotlightRadius = 300,
  clickEffect = true,
  textAutoHide = true,
  intro = true,
}) {
  const frame = useRef(0);
  function move({ pointerType, currentTarget, clientX, clientY }) {
    if (pointerType === 'touch' || reduced()) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => illuminate(currentTarget, clientX, clientY, spotlightRadius));
  }
  return (
    <section className="magic-bento" aria-label={label}>
      <div
        className="magic-grid"
        style={{
          '--cols': columns,
          '--row': rowHeight + 'px',
          '--gap': gap + 'px',
          '--radius': radius + 'px',
          '--reach': spotlightRadius + 'px',
        }}
        data-glow={enableBorderGlow}
        data-light={enableSpotlight}
        data-intro={intro}
        data-hide={textAutoHide}
        onPointerMove={enableBorderGlow || enableSpotlight ? move : undefined}
        onPointerLeave={(e) => {
          cancelAnimationFrame(frame.current);
          delete e.currentTarget.dataset.lit;
        }}
        onPointerDown={clickEffect ? pulse : undefined}
        onClick={(e) => {
          if (clickEffect && !e.detail) pulse(e);
        }}
        onAnimationEnd={(e) => {
          if (e.animationName === 'ink-pulse') e.target.classList.remove('pulsing');
        }}
      >
        {children}
      </div>
    </section>
  );
}

export function Stamp({ icon: Icon, caption }) {
  return (
    <span className="stamp" aria-hidden="true">
      <span>{caption}</span>
      <ArrowUpRight size={23} />
      <Icon size={54} strokeWidth={1.7} />
    </span>
  );
}
