import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { CreateJobResponse, JobDetail, JobSummary } from '../types/job';

export const jobsApi = createApi({
  reducerPath: 'jobsApi',
  // Resolved against window.location.origin (not a bare relative string): Node's
  // native fetch/Request — used by both the real app and jsdom-based tests — require
  // an absolute URL, unlike a browser's fetch which resolves relative URLs itself.
  baseQuery: fetchBaseQuery({ baseUrl: `${window.location.origin}/api/` }),
  tagTypes: ['Job', 'JobList'],
  endpoints: (builder) => ({
    createJob: builder.mutation<CreateJobResponse, string[]>({
      query: (urls) => ({ url: 'jobs', method: 'POST', body: { urls } }),
      invalidatesTags: ['JobList'],
    }),
    listJobs: builder.query<JobSummary[], void>({
      query: () => 'jobs',
      providesTags: ['JobList'],
    }),
    getJob: builder.query<JobDetail, string>({
      query: (id) => `jobs/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Job', id }],
    }),
    cancelJob: builder.mutation<JobDetail, string>({
      query: (id) => ({ url: `jobs/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Job', id }, 'JobList'],
    }),
  }),
});

export const { useCreateJobMutation, useListJobsQuery, useGetJobQuery, useCancelJobMutation } = jobsApi;
