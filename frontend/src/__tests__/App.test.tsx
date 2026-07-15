import { screen } from '@testing-library/react';
import { App } from '../App';
import { renderWithStore, stubFetchJson } from '../test/testUtils';

describe('App', () => {
  it('renders the page heading, form and job list sections', async () => {
    stubFetchJson([]);

    renderWithStore(<App />);

    expect(screen.getByRole('heading', { name: 'URL Checker' })).toBeInTheDocument();
    expect(screen.getByLabelText(/urls/i)).toBeInTheDocument();
    expect(await screen.findByText(/no jobs yet/i)).toBeInTheDocument();
  });
});
