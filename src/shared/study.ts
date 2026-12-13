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
    | 'done'
    | 'focus'
    | 'reset'
    | 'pin'
    | 'archive'
    | 'rename'
    | 'complete';
  answer?: number;
  value?: string;
  key?: string;
  concept?: string;
  tab?: string;
}
interface Dashboard {
  books: BookSummary[];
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
