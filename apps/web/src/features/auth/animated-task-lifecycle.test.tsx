import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AnimatedTaskLifecycle } from './animated-task-lifecycle';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shows the approved stages in order', () => {
  render(<AnimatedTaskLifecycle />);
  expect(
    screen.getAllByRole('listitem').map((item) => item.textContent),
  ).toEqual(['Assigned', 'In Progress', 'Under Review', 'Completed']);
});

it('keeps a manual pause across tab changes and resumes on request', () => {
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('visible');
  render(<AnimatedTaskLifecycle />);
  const figure = screen.getByRole('figure');
  const paused = () => figure.getAttribute('data-paused');
  expect(paused()).toBe('false');
  visibility.mockReturnValue('hidden');
  fireEvent(document, new Event('visibilitychange'));
  expect(paused()).toBe('true');
  visibility.mockReturnValue('visible');
  fireEvent(document, new Event('visibilitychange'));
  expect(paused()).toBe('false');
  fireEvent.click(screen.getByRole('button', { name: /pause/i }));
  fireEvent(document, new Event('visibilitychange'));
  expect(paused()).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /resume/i }));
  expect(paused()).toBe('false');
});
