import { api } from './axiosInstance';
import { unwrap } from './response';
import type { ApiResponse, Overview } from '../types';

const SALES_DAYS = 7;

// The browser knows when a day starts for the admin. Time zone names differ between systems, so none is sent.
const lastDayStarts = () => {
  const today = new Date();
  return Array.from({ length: SALES_DAYS }, (_, index) => {
    const daysAgo = SALES_DAYS - 1 - index;
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo).toISOString();
  });
};

export const getOverview = () => {
  const params = new URLSearchParams(lastDayStarts().map((dayStart) => ['dayStarts', dayStart]));
  return api.get<ApiResponse<Overview>>('/overview', { params }).then(unwrap);
};
