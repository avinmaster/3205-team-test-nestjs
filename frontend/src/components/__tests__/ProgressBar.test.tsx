import { render, screen } from '@testing-library/react';
import { ProgressBar } from '../ProgressBar';

describe('ProgressBar', () => {
  it('computes the percentage from done/total', () => {
    render(<ProgressBar done={2} total={4} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByText('2 of 4 processed (50%)')).toBeInTheDocument();
  });

  it('renders 0% without dividing by zero when total is 0', () => {
    render(<ProgressBar done={0} total={0} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
});
