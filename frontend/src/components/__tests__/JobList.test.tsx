import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { JobList } from '../JobList';
import { renderWithStore, stubFetchJson } from '../../test/testUtils';

const JOBS = [
  {
    id: 'job-aaaaaaaa-1111',
    createdAt: '2026-01-01T00:00:00.000Z',
    status: 'completed',
    totalUrls: 3,
    successCount: 3,
    errorCount: 0,
  },
  {
    id: 'job-bbbbbbbb-2222',
    createdAt: '2026-01-02T00:00:00.000Z',
    status: 'in_progress',
    totalUrls: 2,
    successCount: 0,
    errorCount: 0,
  },
];

describe('JobList', () => {
  beforeEach(() => {
    stubFetchJson(JOBS);
  });

  it('renders every job with its status and stats', async () => {
    renderWithStore(<JobList />);

    expect(await screen.findByText(JOBS[0].id.slice(0, 8))).toBeInTheDocument();
    expect(screen.getByText(JOBS[1].id.slice(0, 8))).toBeInTheDocument();
    expect(screen.getByText('3✓ / 0✗ / 3 total')).toBeInTheDocument();
  });

  it('sets the clicked job as active in the store', async () => {
    const { store } = renderWithStore(<JobList />);

    const item = await screen.findByText(JOBS[1].id.slice(0, 8));
    await userEvent.click(item);

    expect(store.getState().ui.activeJobId).toBe(JOBS[1].id);
  });

  it('shows an empty state when there are no jobs', async () => {
    stubFetchJson([]);
    renderWithStore(<JobList />);

    expect(await screen.findByText(/no jobs yet/i)).toBeInTheDocument();
  });
});
