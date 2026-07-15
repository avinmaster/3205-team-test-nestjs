import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { JobForm } from '../JobForm';
import { renderWithStore, stubFetchJson } from '../../test/testUtils';

describe('JobForm', () => {
  beforeEach(() => {
    stubFetchJson({ jobId: 'job-123' }, { status: 201 });
  });

  it('disables submit until at least one URL is entered', async () => {
    const { store } = renderWithStore(<JobForm />);
    const submit = screen.getByRole('button', { name: /запустить проверку/i });
    expect(submit).toBeDisabled();

    const textarea = screen.getByLabelText(/urls/i);
    await userEvent.type(textarea, 'https://example.com');
    expect(submit).toBeEnabled();
    expect(store.getState().ui.activeJobId).toBeNull();
  });

  it('submits parsed, trimmed URLs and sets the created job as active', async () => {
    const fetchMock = stubFetchJson({ jobId: 'job-123' }, { status: 201 });
    const { store } = renderWithStore(<JobForm />);

    const textarea = screen.getByLabelText(/urls/i);
    await userEvent.type(textarea, '  https://a.com  {enter}https://b.com{enter}{enter}');
    await userEvent.click(screen.getByRole('button', { name: /запустить проверку/i }));

    await waitFor(() => expect(store.getState().ui.activeJobId).toBe('job-123'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [request] = fetchMock.mock.calls[0] as [Request];
    expect(request.method).toBe('POST');
    expect(await request.json()).toEqual({ urls: ['https://a.com', 'https://b.com'] });
  });
});
