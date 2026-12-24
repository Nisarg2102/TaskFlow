'use client';

import type { ProfileResponse } from '@tasky/contracts';
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';
import {
  formatSignInMethodLabel,
  getInitials,
  getRoleLabel,
} from './profile-helpers';

export function InitialsAvatar({
  fullName,
  size = 'lg',
}: {
  readonly fullName: string;
  readonly size?: 'md' | 'lg';
}) {
  const initials = getInitials(fullName);
  const sizeClass =
    size === 'md'
      ? 'h-11 w-11 text-base'
      : 'h-14 w-14 text-lg sm:h-16 sm:w-16 sm:text-xl';

  return (
    <div
      aria-hidden="true"
      data-testid="profile-initials-avatar"
      className={`flex shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-[#F1DCE2] font-bold tracking-tight text-[#600019] shadow-xs select-none ${sizeClass}`}
    >
      {initials}
    </div>
  );
}

export function ProfileHeader({
  profile,
}: {
  readonly profile: ProfileResponse;
}) {
  return (
    <section
      aria-label="Account summary"
      className="rounded-[6px] border border-[#600019]/20 bg-gradient-to-r from-[#800020] via-[#760009] to-[#600019] px-4 py-3.5 text-white shadow-sm sm:px-6 sm:py-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <InitialsAvatar fullName={profile.fullName} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                My Profile
              </span>
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/25 bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {getRoleLabel(profile.role)}
              </span>
            </div>
            <h1
              data-testid="profile-header-name"
              className="truncate text-lg font-bold tracking-tight text-white sm:text-xl"
            >
              {profile.fullName}
            </h1>
            <p
              data-testid="profile-header-email"
              className="flex items-center gap-1.5 break-all text-xs text-white/95 sm:text-sm"
            >
              <Mail
                className="h-3.5 w-3.5 shrink-0 opacity-85"
                aria-hidden="true"
              />
              <span>{profile.email}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 lg:shrink-0 lg:justify-end">
          {profile.authenticationMethods.map((method) => (
            <span
              key={method}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/25 bg-black/15 px-2.5 py-1 text-xs font-medium text-white"
            >
              <KeyRound className="h-3 w-3 opacity-85" aria-hidden="true" />
              {formatSignInMethodLabel(method)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
