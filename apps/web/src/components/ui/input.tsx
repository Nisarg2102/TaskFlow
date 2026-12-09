import { forwardRef, useId, type InputHTMLAttributes } from 'react';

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

  return (
    <div className="flex flex-col gap-1.5">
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
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`min-h-[40px] w-full rounded-[4px] border bg-white px-3 py-2 text-sm text-[#1a1c1e] placeholder:text-slate-400 focus:outline-none ${
          error
            ? 'border-red-700 focus-visible:outline-red-700'
            : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
        } disabled:bg-slate-100 disabled:text-slate-500 ${className}`.trim()}
        {...rest}
      />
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
