import { expect, test } from 'vitest';
import { recommend, type Skill } from '../features/dashboard/skills';

test('recommendations prioritize unfinished attempts and move on after passing', () => {
  const first: Skill = {
    name: 'Loops',
    id: 'loops',
    track: 'python',
    task: '',
    sample: '',
    question: '',
    options: [],
    attempts: 0,
    verified: null,
  };
  const retry = { ...first, id: 'lists', attempts: 2 };
  const passed = { ...retry, verified: '2026-12-16' };
  expect(recommend([first, retry])).toBe(retry);
  expect(recommend([first, passed])).toBe(first);
  expect(recommend([passed])).toBeUndefined();
});
