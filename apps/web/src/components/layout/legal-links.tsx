import Link from 'next/link';

export function LegalLinks() {
  return (
    <nav
      aria-label="Policies"
      className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-[var(--brand-primary)] underline underline-offset-4"
    >
      <Link href="/about" className="py-1">
        About TaskFlow
      </Link>
      <Link href="/privacy-policy" className="py-1">
        Privacy Policy
      </Link>
      <Link href="/terms-of-service" className="py-1">
        Terms of Service
      </Link>
    </nav>
  );
}
