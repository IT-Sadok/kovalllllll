import { api } from './axiosInstance';
import { unwrap } from './response';
import type { ApiResponse, Overview } from '../types';

// The server groups sales by day, and a day starts at midnight where the admin is.
export const getOverview = () =>
  api
    .get<ApiResponse<Overview>>('/overview', {
      params: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    })
    .then(unwrap);
