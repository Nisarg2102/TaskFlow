import { redirect } from 'next/navigation';
import { expect, it, vi } from 'vitest';
import Home from './page';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

it('enters the dashboard through its session-aware route', () => {
  Home();
  expect(redirect).toHaveBeenCalledWith('/dashboard');
});
