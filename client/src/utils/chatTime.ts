export const isSameDay = (first: string | Date, second: string | Date) =>
  new Date(first).toDateString() === new Date(second).toDateString();

export const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

export const formatDay = (value: string) => {
  const date = new Date(value);
  const today = new Date();
  if (isSameDay(date, today)) return 'Today';

  const year = date.getFullYear() === today.getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year });
};

export const formatChatTime = (value: string) => {
  const time = formatTime(value);
  return isSameDay(value, new Date()) ? time : `${formatDay(value)}, ${time}`;
};
