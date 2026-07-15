import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { jobsApi } from '../api/jobsApi';
import uiReducer from '../store/uiSlice';

export function renderWithStore(ui: ReactElement) {
  const store = configureStore({
    reducer: {
      ui: uiReducer,
      [jobsApi.reducerPath]: jobsApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(jobsApi.middleware),
  });

  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

/**
 * Stubs global `fetch` via vi.stubGlobal (a plain `global.fetch = ...` assignment is
 * not reliably observed by RTK Query) and returns the mock so tests can assert on
 * calls. Automatically restored after each test because `unstubGlobals` is enabled
 * in the Vitest config. RTK Query's fetchBaseQuery calls `fetch(request: Request)`
 * with a single already-built Request object, not a (url, init) tuple.
 */
export function stubFetchJson(body: unknown, init: ResponseInit = { status: 200 }) {
  const mock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), init));
  vi.stubGlobal('fetch', mock);
  return mock;
}

export function stubFetchImpl(impl: (request: Request) => Promise<Response>) {
  const mock = vi.fn().mockImplementation(impl);
  vi.stubGlobal('fetch', mock);
  return mock;
}
