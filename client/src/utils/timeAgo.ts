import { formatDay } from './chatTime';

const MINUTE_MS = 60_000;

export const formatDuration = (since: string) => {
  const minutes = Math.floor((Date.now() - new Date(since).getTime()) / MINUTE_MS);
  if (minutes < 1) return 'less than a minute';
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;

  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day' : `${days} days`;
};

export const formatTimeAgo = (value: string) => {
  const age = Date.now() - new Date(value).getTime();
  if (age < MINUTE_MS) return 'Just now';
  return age < 24 * 60 * MINUTE_MS ? `${formatDuration(value)} ago` : formatDay(value);
};

export const isOlderThanDay = (value: string) => Date.now() - new Date(value).getTime() >= 24 * 60 * MINUTE_MS;
