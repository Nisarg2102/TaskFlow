import Link from 'next/link';
import type { ReactNode } from 'react';
import { LegalLinks } from '../../src/components/layout/legal-links';

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-12 sm:px-8">
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] py-6 text-[var(--brand-primary)]">
        <span className="text-2xl font-bold">TaskFlow</span>
        <Link
          href="/login"
          className="py-1 font-semibold underline underline-offset-4"
        >
          Sign in
        </Link>
      </header>
      <main
        id="main-content"
        className="py-8 leading-7 [overflow-wrap:anywhere] [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:mt-3"
      >
        {children}
        <h2>Contact</h2>
        <p>
          For support or privacy requests, email{' '}
          <a
            className="text-[var(--brand-primary)] underline underline-offset-4"
            href="mailto:nisarg21022006@gmail.com"
          >
            nisarg21022006@gmail.com
          </a>
          . Never send a password or verification code.
        </p>
      </main>
      <footer className="border-t border-[var(--border-subtle)]">
        <LegalLinks />
      </footer>
    </div>
  );
}
