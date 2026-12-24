'use client';

import type { EmployeeRole } from '@tasky/contracts';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { RoleNavigation } from '../navigation/role-navigation';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

export interface AppShellProps {
  readonly role: EmployeeRole;
  readonly userName: string;
  readonly currentPath?: string;
  readonly headerActions?: ReactNode;
  readonly onSignOut?: () => void;
  readonly signingOut?: boolean;
  readonly children: ReactNode;
}

export function AppShell({
  role,
  userName,
  currentPath,
  headerActions,
  onSignOut,
  signingOut = false,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSidebarSignOut = (isCollapsed: boolean, closeMobile: boolean) =>
    onSignOut ? (
      <div className="border-t border-[#e2e2e2] px-2 py-2">
        <button
          type="button"
          disabled={signingOut}
          title={isCollapsed ? 'Sign out' : undefined}
          onClick={() => {
            if (closeMobile) {
              setMobileMenuOpen(false);
            }
            onSignOut();
          }}
          className="flex min-h-[40px] w-full cursor-pointer items-center gap-3 rounded-[4px] px-3 py-2 text-left text-sm font-medium text-[#760009] transition-colors hover:bg-red-50 disabled:opacity-60"
        >
          <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className={isCollapsed ? 'visually-hidden' : 'truncate'}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </span>
        </button>
      </div>
    ) : null;

  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#1a1c1e]">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          className={`hidden shrink-0 flex-col border-r border-[#e2e2e2] bg-white transition-[width] duration-150 md:flex ${
            sidebarCollapsed ? 'w-[64px]' : 'w-[240px]'
          }`}
        >
          <div className="flex h-14 items-center justify-between border-b border-[#e2e2e2] px-3">
            {!sidebarCollapsed ? (
              <Link
                href="/dashboard"
                className="text-base font-bold tracking-tight text-[#760009] hover:opacity-90"
              >
                TaskFlow
              </Link>
            ) : (
              <Link
                href="/dashboard"
                aria-label="TaskFlow Dashboard"
                className="mx-auto text-sm font-bold text-[#760009] hover:opacity-90"
              >
                TF
              </Link>
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-label={
                sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              }
              aria-expanded={!sidebarCollapsed}
              onClick={() => setSidebarCollapsed((prev) => !prev)}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen aria-hidden="true" className="h-4 w-4" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <RoleNavigation
              role={role}
              currentPath={currentPath}
              collapsed={sidebarCollapsed}
            />
            {renderSidebarSignOut(sidebarCollapsed, false)}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40"
            />
            <aside
              id="mobile-navigation-drawer"
              aria-label="Mobile workspace navigation"
              className="relative z-50 flex w-[240px] flex-col border-r border-[#e2e2e2] bg-white"
            >
              <div className="flex h-14 items-center justify-between border-b border-[#e2e2e2] px-3">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-base font-bold tracking-tight text-[#760009] hover:opacity-90"
                >
                  TaskFlow
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <RoleNavigation
                  role={role}
                  currentPath={currentPath}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
                {renderSidebarSignOut(false, true)}
              </div>
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#e2e2e2] bg-white px-3 sm:px-6">
            <div className="flex shrink-0 items-center gap-2 md:hidden">
              <Button
                variant="outline"
                size="sm"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu aria-hidden="true" className="h-4 w-4" />
              </Button>
              <Link
                href="/dashboard"
                className="text-sm font-semibold text-[#1a1c1e] hover:text-[#760009]"
              >
                TaskFlow
              </Link>
            </div>

            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
              {process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true' ? (
                <span className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900">
                  <span className="sm:hidden">DEMO</span>
                  <span className="hidden sm:inline">DEMO ENVIRONMENT</span>
                </span>
              ) : null}
              <div
                id="dashboard-tools"
                className="min-w-0 flex-1 empty:hidden"
              />
              {headerActions}
              <div className="flex min-w-0 items-center gap-1.5 text-sm sm:gap-2">
                <span className="truncate font-medium text-[#1a1c1e]">
                  {userName}
                </span>
                <Badge variant="neutral" className="shrink-0">
                  {role}
                </Badge>
              </div>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
