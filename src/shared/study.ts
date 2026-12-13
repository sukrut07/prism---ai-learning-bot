import { api, type Notebook } from '../workspace/api';

export interface BookSummary extends Notebook {
  revision: number;
  demo: boolean;
  archive: boolean;
  pin: boolean;
  lesson?: string;
  path: boolean;
  resume?: { concept: string; tab: string; key: string };
}
export interface StudyAction {
  action:
    | 'check'
    | 'review'
    | 'practice'
    | 'open'
    | 'save'
    | 'task'
    | 'edit-task'
    | 'delete-task'
    | 'done'
    | 'focus'
    | 'reset'
    | 'pin'
    | 'archive'
    | 'rename'
    | 'complete';
  due?: string;
  answer?: number;
  value?: string;
  key?: string;
  concept?: string;
  tab?: string;
}
export interface DailyTask {
  book: string;
  id: string;
  title: string;
  due: string;
  kind: 'Study' | 'Assignment' | 'Exam';
  done?: boolean;
  completedAt?: number;
}
export interface ActivityDay {
  reviews: number;
  attempts: number;
  seconds: number;
  sessions: number;
  completed: number;
}
export interface StudyActivity {
  today: string;
  goal: number;
  streak: { current: number; best: number };
  visits: string[];
  days: Record<string, ActivityDay>;
  tasks: DailyTask[];
}
interface Dashboard {
  activity: StudyActivity;
  books: BookSummary[];
  sharedBooks: (Notebook & { owner: string; shared: true })[];
  metrics: { correct: number; checks: number; reviewed: number; seconds: number; assessed: number };
  recent: { id: string; book: string; title: string; kind: string }[];
  weekly: number[];
  resources: {book:string; concept:string; reason:string; title:string}[];
  assignments: {id:string; title:string; material:string; due:string}[];
  alerts: {book:string; state:string; error?:string}[];
  queue: { book: string; title: string; kind: string; feature?: string; concept?:string; minutes?: number; due?: string }[];
}
export const loadDashboard = (offset = 0) => api<Dashboard>('/dashboard?offset=' + offset);
export const updateLearning = (book: string, revision: number, action: StudyAction) =>
  api<{ revision: number }>('/notebooks/' + book + '/learning', 'PATCH', { revision, ...action });
