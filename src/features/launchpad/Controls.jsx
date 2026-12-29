import React from 'react';

export const labels = {
  name: 'Display name',
  bio: 'Biography',
  repo: 'GitHub repository URL',
  live: 'Deployment URL',
  team: 'Team size',
  stack: 'Technology stack',
  job: 'Job description',
  required: 'Required skills, comma separated',
  custom: 'Custom role',
  date: 'Interview date and time',
  contact: 'Contact details',
};
export function Fields({ keys, value, onChange }) {
  return keys.map((k) => {
    const Tag = [
      'bio',
      'education',
      'experience',
      'coursework',
      'responsibility',
      'achievements',
      'certifications',
      'description',
      'problem',
      'contribution',
      'architecture',
      'features',
      'challenges',
      'outcomes',
      'job',
    ].includes(k)
      ? 'textarea'
      : 'input';
    return (
      <label key={k}>
        {labels[k] || k[0].toUpperCase() + k.slice(1)}
        <Tag
          value={value[k] ?? ''}
          type={k === 'team' ? 'number' : k === 'date' ? 'datetime-local' : k === 'color' ? 'color' : 'text'}
          onChange={(e) => onChange({ ...value, [k]: e.target.value })}
        />
      </label>
    );
  });
}
export function Pick({ title, value, options, set }) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  );
}
export function Panel({ title, children, wide = false }) {
  return (
    <section className={'desk-panel ' + (wide ? 'lp-wide' : '')}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
