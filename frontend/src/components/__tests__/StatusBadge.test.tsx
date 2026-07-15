import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it('renders the status text with underscores replaced by spaces', () => {
    render(<StatusBadge status="in_progress" />);
    expect(screen.getByTestId('status-badge')).toHaveTextContent('in progress');
  });

  it('renders every known status without crashing', () => {
    const statuses = ['pending', 'in_progress', 'completed', 'success', 'cancelled', 'failed', 'error'] as const;
    for (const status of statuses) {
      const { unmount } = render(<StatusBadge status={status} />);
      expect(screen.getByTestId('status-badge')).toBeInTheDocument();
      unmount();
    }
  });
});
