import React, { useEffect, useRef } from 'react';
import './counter.css';

export default function Counter({ value, clock = false }) {
  const previous = useRef(value);
  const direction = value >= previous.current ? 'up' : 'down';
  useEffect(() => {
    previous.current = value;
  }, [value]);
  const digits = clock
    ? [Math.floor(value / 60), value % 60].map((n) => String(n).padStart(2, '0')).join(':')
    : String(value);
  return (
    <span className="pr-counter" data-dir={direction}>
      {Array.from(digits, (char, i) => (
        <span key={digits.length - i}>
          <span key={char} style={{ '--order': i }}>
            {char}
          </span>
        </span>
      ))}
    </span>
  );
}
