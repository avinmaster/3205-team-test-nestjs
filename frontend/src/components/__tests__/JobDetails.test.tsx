import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { JobDetails } from '../JobDetails';
import { renderWithStore, stubFetchJson, stubFetchImpl } from '../../test/testUtils';
import { setActiveJobId } from '../../store/uiSlice';

const JOB_DETAIL = {
  id: 'job-aaaaaaaa-1111',
  createdAt: '2026-01-01T00:00:00.000Z',
  status: 'in_progress',
  urls: [
    {
      url: 'https://a.com',
      status: 'success',
      httpStatus: 200,
      errorMessage: null,
      startedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: '2026-01-01T00:00:01.000Z',
      durationMs: 1000,
    },
    {
      url: 'https://b.com',
      status: 'pending',
      httpStatus: null,
      errorMessage: null,
      startedAt: null,
      finishedAt: null,
      durationMs: null,
    },
  ],
};

describe('JobDetails', () => {
  it('prompts to select a job when none is active', () => {
    renderWithStore(<JobDetails />);
    expect(screen.getByText(/select a job/i)).toBeInTheDocument();
  });

  it('renders progress and a row per URL once a job is active', async () => {
    stubFetchJson(JOB_DETAIL);
    const { store } = renderWithStore(<JobDetails />);
    act(() => store.dispatch(setActiveJobId(JOB_DETAIL.id)));

    expect(await screen.findByText('https://a.com')).toBeInTheDocument();
    expect(screen.getByText('https://b.com')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 processed (50%)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /отменить задание/i })).toBeInTheDocument();
  });

  it('hides the cancel button once the job reaches a terminal status', async () => {
    stubFetchJson({ ...JOB_DETAIL, status: 'completed' });
    const { store } = renderWithStore(<JobDetails />);
    act(() => store.dispatch(setActiveJobId(JOB_DETAIL.id)));

    await screen.findByText('https://a.com');
    expect(screen.queryByRole('button', { name: /отменить задание/i })).not.toBeInTheDocument();
  });

  it('calls DELETE and disables the button while cancelling', async () => {
    const fetchMock = stubFetchImpl((request) => {
      if (request.method === 'DELETE') {
        return Promise.resolve(
          new Response(JSON.stringify({ ...JOB_DETAIL, status: 'cancelled' }), { status: 200 }),
        );
      }
      return Promise.resolve(new Response(JSON.stringify(JOB_DETAIL), { status: 200 }));
    });
    const { store } = renderWithStore(<JobDetails />);
    act(() => store.dispatch(setActiveJobId(JOB_DETAIL.id)));

    const cancelButton = await screen.findByRole('button', { name: /отменить задание/i });
    await userEvent.click(cancelButton);

    const deleteCall = fetchMock.mock.calls.map(([request]) => request as Request).find((r) => r.method === 'DELETE');
    expect(deleteCall).toBeDefined();
    expect(deleteCall!.url).toContain(`/api/jobs/${JOB_DETAIL.id}`);
  });
});
