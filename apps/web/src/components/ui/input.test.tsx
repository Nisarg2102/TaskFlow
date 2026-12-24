import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Input } from './input';

afterEach(cleanup);

it.each(['Password', 'New password', 'Current password'])(
  'toggles %s without submitting or losing the value',
  (label) => {
    const submit = vi.fn((event: Event) => event.preventDefault());
    render(
      <form>
        <Input label={label} type="password" required />
      </form>,
    );
    const field = screen.getByLabelText<HTMLInputElement>(label, {
      exact: false,
      selector: 'input',
    });
    field.form?.addEventListener('submit', submit);
    expect(field.type).toBe('password');
    fireEvent.change(field, { target: { value: 'test value' } });
    fireEvent.click(
      screen.getByRole('button', { name: 'Show ' + label.toLowerCase() }),
    );
    expect(field.type).toBe('text');
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide ' + label.toLowerCase() }),
    );
    expect(field.type).toBe('password');
    expect(field.value).toBe('test value');
    expect(submit).not.toHaveBeenCalled();
  },
);

it('keeps fields independent and excludes non-password inputs', () => {
  render(
    <>
      <Input label="Email" type="email" />
      <Input label="Password" type="password" />
      <Input label="Confirm password" type="password" />
    </>,
  );
  expect(screen.getAllByRole('button')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText<HTMLInputElement>('Confirm password').type).toBe(
    'password',
  );
});
