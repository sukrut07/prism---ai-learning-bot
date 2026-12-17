import React from 'react';

export default function Stepper({ step, go, disabled }) {
  return (
    <div className="account-steps" role="group" aria-label="Account setup">
      {['Account', 'Start page', 'Review'].map((label, i) => (
        <button
          type="button"
          key={label}
          disabled={disabled}
          aria-current={step === i ? 'step' : undefined}
          onClick={() => go(i)}
        >
          <span>{i + 1}</span>
          {label}
        </button>
      ))}
    </div>
  );
}
