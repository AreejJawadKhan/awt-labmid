import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Dashboard from '@/components/Dashboard';

const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body });
const resource = { id: 1, name: 'Arduino Uno Kit', description: '', category: 'Electronics', totalQty: 10, availableQty: 1 };

test('a 409 removes the optimistic loan and shows the API message', async () => {
  let answer!: (value: unknown) => void;
  global.fetch = jest.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return new Promise((resolve) => (answer = resolve)); // held until the test answers
    return Promise.resolve(reply(200, url.includes('resources') ? { data: [resource] } : { data: [] }));
  }) as unknown as typeof fetch;

  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Dashboard />
    </QueryClientProvider>,
  );
  await screen.findByText('You have no loans yet');
  await screen.findByRole('option', { name: 'Arduino Uno Kit (1 left)' });

  fireEvent.change(screen.getByLabelText('Equipment'), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '5' } });
  fireEvent.change(screen.getByLabelText('Return date'), {
    target: { value: new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-CA') },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Request loan' }));

  expect(await screen.findByText('saving…')).toBeInTheDocument(); // shown before the API replies
  answer(reply(409, { error: { message: 'Not enough units left' } }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Not enough units left');
  await waitFor(() => expect(screen.queryByText('saving…')).not.toBeInTheDocument()); // rolled back
});
