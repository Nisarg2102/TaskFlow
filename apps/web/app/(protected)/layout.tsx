import type { ReactNode } from 'react';

export default function ProtectedGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#1a1c1e]">{children}</div>
  );
}
