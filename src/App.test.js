import { render, screen } from '@testing-library/react';
import Home from './Pages/Home';

test('renders the image upload experience', () => {
  render(<Home />);

  expect(screen.getByRole('heading', { name: 'InstaGrid' })).toBeTruthy();
  expect(screen.getByText('Drop an image here')).toBeTruthy();
});
