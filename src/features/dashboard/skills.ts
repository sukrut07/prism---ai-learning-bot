import { api } from '../../workspace/api';

export interface Skill {
  id: string;
  track: string;
  name: string;
  task: string;
  sample: string;
  question: string;
  options: string[];
  attempts: number;
  verified: string | null;
}
interface Profile {
  notebooks: { id: string; title: string }[];
  tracks: Record<string, string>;
  name: string;
  lessons: Skill[];
  token: string | null;
  tutor: boolean;
  runner: boolean;
}

export const loadCareer = () => api<Profile>('/career');

export function recommend(path: Skill[]) {
  const remaining = path.filter((skill) => !skill.verified);
  return remaining.find((skill) => skill.attempts > 0) ?? remaining[0];
}

export const labGuides: Record<string, string> = {
  loops:
    'Keep a running total. Check positivity and parity separately. Aim for one pass and constant auxiliary space.',
  lists: 'Save the final item before shifting the others. Slicing takes linear time and space.',
  maps: 'Count occurrences first, then revisit the original order. Expect linear time and space proportional to the number of distinct words.',
  stack:
    'Remember unmatched openers in a stack. A closer without an opener fails immediately. Time and worst-case space are linear.',
  queue:
    'Use a deque so removing the oldest item takes constant time. Ignore a removal when the queue is empty.',
  bfs: 'Build both directions of every edge. Track distance when enqueuing a vertex. With adjacency lists, time and storage are O(V + E).',
};
