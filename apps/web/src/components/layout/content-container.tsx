import type { ReactNode } from 'react';

export function ContentContainer({
  children,
  className = '',
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={`mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
