import type { StudyActivity } from '../../shared/study';

// Date keys already describe the learner's local day. Use UTC only for calendar arithmetic.
export function shift(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function monday(day: string) {
  return shift(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
}

export function label(day: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
}

export function series(activity: StudyActivity, length: number) {
  const visits = new Set(activity.visits);
  return Array.from({ length }, (_, index) => {
    const day = shift(activity.today, index - length + 1);
    const data = activity.days[day] ??
      { attempts: 0, reviews: 0, sessions: 0, completed: 0, seconds: 0 };
    const actions = data.attempts + data.reviews + data.sessions + data.completed;
    return { ...data, day, actions, visited: visits.has(day), minutes: data.seconds / 60 };
  });
}

export function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  if (seconds > 0 && !minutes) return seconds + 's';
  return minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm' : minutes + 'm';
}
