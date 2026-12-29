import React from 'react';

// Original vector mascot. Each panel pairs a different tool with the same prism.
export default function Comic({ scene }) {
  const ink = '#201928';
  return (
    <svg viewBox="0 0 300 240" aria-hidden="true" className="comic">
      <g stroke={ink} strokeWidth="3.3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 210 Q96 160 300 189 V250 H0Z" fill="#fff5dd" />
        <ellipse fill={ink} cx="150" cy="205" rx="100" ry="9" />
        <g fill="#fff7e8">
          <path d="M39 37l6 20 15 5-16 6-6 18-5-18-17-6 17-5Z" />
          <path d="M238 25l4 14 14 5-13 5-5 16-5-16-13-5 13-5Z" />
        </g>
        <g fill="none" strokeWidth="7">
          <path d="M113 149Q99 168 110 190M171 145Q196 160 185 191" />
        </g>
        <path d="M117 180Q83 170 77 201H123ZM178 179Q215 173 219 201H173Z" fill="#ff8059" />
        <path d="M77 195H121M174 195H217M95 182l5 5M201 182l-5 5" fill="none" />
        <g className="buddy">
          <path d="M88 121Q51 162 42 115M194 128Q252 140 249 98" fill="none" strokeWidth="7" />
          <path d="M131 24L214 157H62Z" fill="#c3a2ff" />
          <path d="M131 24L214 157L235 137Z" fill="#8457e2" />
          <path d="M104 64Q130 47 160 66L148 39Q119 5 103 40L99 56Z" fill="#ff775b" />
          <path d="M105 63Q140 44 175 61Q178 71 143 67Z" fill="#ffbd58" />
          {[111, 158].map((x) => (
            <g key={x}>
              <circle fill="#fffdf5" cx={x} cy="100" r="21" />
              <ellipse cx={x + 4} cy="100" rx="5" ry="11" fill={ink} />
            </g>
          ))}
          <path d="M132 99h5M90 95l-7 1M179 95l13-4M119 126Q136 136 153 124Q138 157 119 126Z" fill={ink} />
          <path d="M91 123l12 1M166 123l12-2" stroke="#ff775b" strokeWidth="6" />
          <g transform="translate(249 98) rotate(16)">
            {scene === 0 ? (
              <>
                <path d="M-8 35V-33L0-50L8-33V35Z" fill="#ffe05e" />
                <path d="M-8-33H8M-8 23H8" />
              </>
            ) : scene === 1 ? (
              <>
                <circle r="26" fill="#95eaff" />
                <path d="M18 19l19 19" strokeWidth="9" />
                <path d="M-17 0q2-12 14-16" fill="none" stroke="white" />
              </>
            ) : (
              <path d="M-5-42L-27 1H-6L-12 34L23-13H5L15-42Z" fill="#d8fa65" />
            )}
          </g>
          <g fill="white">
            <path d="M46 129q-15 3-20-13q-14-29-3-29l8 12q-3-29 6-25l6 23q11-15 15-6l-3 19q8 14-9 19Z" />
            <path d="M234 117q-7-16 6-13l18 3q16 4 6 18q-30 18-30-8Z" />
          </g>
        </g>
      </g>
    </svg>
  );
}
