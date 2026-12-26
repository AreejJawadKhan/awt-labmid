import { fireEvent, render, screen } from '@testing-library/react';
import BookingForm from '@/components/BookingForm';

test('booking form shows validation messages for empty input and does not submit', () => {
  const onSubmit = jest.fn();
  render(<BookingForm resources={[]} onSubmit={onSubmit} />);

  fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Request loan' }));

  expect(screen.getByText('Choose an item')).toBeInTheDocument();
  expect(screen.getByText('Quantity must be a whole number, at least 1')).toBeInTheDocument();
  expect(screen.getByText('Choose a return date')).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});
