import type { ReactNode } from 'react';

export default function PublicGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f9f9f9] px-4 py-8 text-[#1a1c1e]">
      <main
        id="main-content"
        className="w-full max-w-md rounded-[4px] border border-[#e2e2e2] bg-white p-6"
      >
        {children}
      </main>
    </div>
  );
}
