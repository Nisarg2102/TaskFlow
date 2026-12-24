'use client';

import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly hideLabel?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    hideLabel = false,
    className = '',
    required,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const isPassword = rest.type === 'password';
  const [visible, setVisible] = useState(false);
  const action = `${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`;
  const Icon = visible ? EyeOff : Eye;
  const field = (
    <input
      ref={ref}
      id={inputId}
      required={required}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={`min-h-[40px] w-full min-w-0 rounded-[4px] border bg-white ${isPassword ? 'pl-3 pr-11 [&::-ms-reveal]:hidden' : 'px-3'} py-2 text-sm text-[#1a1c1e] placeholder:text-slate-400 placeholder:text-ellipsis focus:outline-none ${
        error
          ? 'border-red-700 focus-visible:outline-red-700'
          : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
      } disabled:bg-slate-100 disabled:text-slate-500 ${className}`.trim()}
      {...rest}
      type={isPassword && visible ? 'text' : rest.type}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className={
          hideLabel ? 'visually-hidden' : 'text-sm font-medium text-[#1a1c1e]'
        }
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-[#760009]">
            *
          </span>
        ) : null}
      </label>
      {isPassword ? (
        <div className="relative flex items-center">
          {field}
          <button
            type="button"
            title={action}
            aria-controls={inputId}
            disabled={rest.disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setVisible((current) => !current)}
            className="absolute right-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700 disabled:cursor-default disabled:opacity-50"
          >
            <span className="sr-only">{action}</span>
            <Icon aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ) : (
        field
      )}
      {hint ? (
        <p id={hintId} className="text-xs text-[#64748b]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-red-700"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
});
