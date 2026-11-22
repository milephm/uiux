import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

test('shell shows the five tabs in order', () => {
  render(<MemoryRouter initialEntries={['/explore']}><App /></MemoryRouter>);
  const labels = within(screen.getByRole('navigation')).getAllByRole('link').map((a) => a.textContent);
  expect(labels).toEqual(['Home', 'Explore', 'Order', 'Tour', 'Saved']);
  expect(screen.getByRole('link', { name: 'Explore' })).toHaveAttribute('aria-current', 'page');
});

test('card screens have no bottom bar', () => {
  render(<MemoryRouter initialEntries={['/order/card']}><App /></MemoryRouter>);
  expect(screen.queryByRole('navigation')).toBeNull();
});
