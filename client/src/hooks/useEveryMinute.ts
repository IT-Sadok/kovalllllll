import { useEffect, useReducer } from 'react';

const MINUTE_MS = 60_000;

/** Draws the component again every minute, so texts like "5 min ago" stay true. */
export const useEveryMinute = () => {
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const timer = setInterval(redraw, MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
};
