import { LegalLinks } from '../../src/components/layout/legal-links';
import type { ReactNode } from 'react';
import { AnimatedTaskLifecycle } from '../../src/features/auth/animated-task-lifecycle';

const capabilities = [
  ['Task Assignment', 'Delegate work.'],
  ['Live Progress', 'Stay informed.'],
  ['Employee Workload', 'Manage teams.'],
] as const;

export default function PublicGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-[var(--bg-ground)] md:grid-cols-2">
      <aside
        aria-label="About TaskFlow"
        className="hidden flex-col justify-center bg-linear-to-br from-[var(--brand-primary)] to-[#38070f] px-6 py-12 text-white md:flex lg:px-14"
      >
        <div className="mx-auto w-full max-w-xl">
          <h2 className="max-w-md text-3xl leading-tight font-bold lg:text-5xl">
            Assign tasks. Track progress. Simplify work.
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-white/80">
            One unified workspace to manage employee responsibilities, monitor
            task progress and streamline completion approvals.
          </p>
          <AnimatedTaskLifecycle />
          <dl className="grid grid-cols-3 gap-3 border-t border-white/20 pt-5 text-sm">
            {capabilities.map(([title, description]) => (
              <div key={title}>
                <dt className="font-semibold">{title}</dt>
                <dd className="mt-1 text-white/75">{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
      <main
        id="main-content"
        className="flex min-w-0 items-center justify-center px-4 py-8"
      >
        <div className="w-full max-w-md rounded-[4px] border border-[var(--border-subtle)] bg-white p-6">
          {children}
          <LegalLinks />
        </div>
      </main>
    </div>
  );
}
