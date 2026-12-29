import { expect, it } from 'vitest';
import { makeDraft, summary, toggle } from '../features/dashboard/launchModel';

it('omits unearned job requirements and zero statistics', () => {
  const data = { skills: [], seconds: 0, labs: 0, assessments: 0 };
  expect(summary(data)).toBe('');
  const draft = makeDraft(
    {
      data,
      profile: { projects: [], job: 'SQL required' },
      report: { required: ['SQL', 'Python'], demonstrated: ['Python'] },
    },
    'Role-specific',
  );
  expect(draft.find((s) => s.title === 'Technical skills').text).toBe('Python');
  expect(JSON.stringify(draft)).not.toContain('SQL');
  expect(toggle(toggle([], 0), 0)).toEqual([]);
});
