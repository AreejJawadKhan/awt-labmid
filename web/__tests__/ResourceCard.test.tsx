import { render, screen } from '@testing-library/react';
import ResourceCard from '@/components/ResourceCard';

const resource = { id: 1, name: 'Arduino Uno Kit', description: '', category: 'Electronics', totalQty: 10, availableQty: 4 };

test('resource card shows its availability', () => {
  const { rerender } = render(<ResourceCard resource={resource} />);
  expect(screen.getByText('4 of 10 available')).toBeInTheDocument();

  rerender(<ResourceCard resource={{ ...resource, availableQty: 0 }} />);
  expect(screen.getByText('Out of stock')).toBeInTheDocument();
});
