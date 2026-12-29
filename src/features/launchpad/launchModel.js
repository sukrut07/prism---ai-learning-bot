export const date = (t) => (t ? new Date(t * 1000).toISOString().slice(0, 10) : '—');
export const hours = (t) => (t / 3600).toFixed(2) + ' h';

export function summary(data) {
  return [
    data.seconds && `Logged ${(data.seconds / 3600).toFixed(2)} hours of independent study.`,
    data.labs && `Passed ${data.labs} distinct programming exercises against private cases.`,
    data.assessments && `Completed ${data.assessments} study checks including practice attempts.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function makeDraft({ profile: p, data, report }, style) {
  const relevant = (name) => style !== 'Role-specific' || report.required.includes(name);
  const demonstrated = report.demonstrated.filter(relevant);
  const projects = p.projects.filter(
    (project) =>
      style !== 'Role-specific' ||
      report.required.some((term) => project.stack.toLowerCase().includes(term.toLowerCase())),
  );
  const sections = {
    Contact: [p.contact, p.github, p.linkedin].filter(Boolean).join(' · '),
    Summary: p.bio,
    Education: p.education,
    'Technical skills': demonstrated.join(', '),
    Experience: p.experience,
    Projects: projects
      .map((q) => [q.title, q.contribution, q.outcomes, q.repo].filter(Boolean).join(' · '))
      .join('\n'),
    Certifications: p.certifications,
    Achievements: p.achievements,
    Responsibility: p.responsibility,
    Coursework: p.coursework,
    'Demonstrated competencies': data.skills
      .filter((r) => r.labs.length && relevant(r.name))
      .map((r) => r.name + ' · Passed ' + r.labs.join(', ') + ' against private cases.')
      .join('\n'),
    'Independent learning': summary(data),
    'Portfolio and verification': '',
  };
  const priority =
    {
      Research: ['Education', 'Coursework', 'Projects'],
      Internship: ['Education', 'Projects', 'Technical skills'],
      'Role-specific': ['Technical skills', 'Demonstrated competencies', 'Projects'],
      'Academic CV': ['Education', 'Certifications', 'Achievements'],
    }[style] || [];
  const order = [
    'Contact',
    ...priority,
    ...Object.keys(sections).filter((k) => k !== 'Contact' && !priority.includes(k)),
  ];
  return order.map((title) => ({ title, text: sections[title], visible: !!sections[title] }));
}

export function toggle(values, item) {
  return values.includes(item) ? values.filter((v) => v !== item) : [...values, item];
}
