import React, { useRef, useState } from 'react';

// Horizontal dragging opens or closes a folder. The papers remain real buttons.
export default function Folder({ label, items, onItemClick, color = '#95baff' }) {
  const [open, setOpen] = useState(false),
    start = useRef(null),
    dragged = useRef(false);
  return (
    <div className="pop-folder" data-open={open} style={{ '--folder': color }}>
      <button
        type="button"
        className="folder-tab"
        aria-expanded={open}
        aria-label={label + ' folder'}
        onPointerDown={(e) => {
          start.current = e.clientX;
          dragged.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          const delta = e.clientX - start.current;
          if (Math.abs(delta) > 18) {
            dragged.current = true;
            setOpen(delta > 0);
          }
        }}
        onClick={(e) => {
          if (!dragged.current || !e.detail) setOpen(!open);
          dragged.current = false;
        }}
      >
        <span className="flap" aria-hidden="true">
          <i />
          <i />
          <i />
          <b />
        </span>
        <strong>{label}</strong>
        <span>{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="spread">
          {items.map((item, index) => (
            <button
              key={item.label}
              type="button"
              className="paper"
              style={{ '--n': index }}
              onClick={() => onItemClick(item, index)}
            >
              {item.label} ↗
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
