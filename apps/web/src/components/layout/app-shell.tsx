'use client';

import type { EmployeeRole } from '@tasky/contracts';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { RoleNavigation } from '../navigation/role-navigation';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

export interface AppShellProps {
  readonly role: EmployeeRole;
  readonly userName: string;
  readonly currentPath?: string;
  readonly headerActions?: ReactNode;
  readonly children: ReactNode;
}

export function AppShell({
  role,
  userName,
  currentPath,
  headerActions,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
              <span className="text-base font-bold tracking-tight text-[#760009]">
                TaskFlow
              </span>
            ) : (
              <span className="mx-auto text-sm font-bold text-[#760009]">
                TF
              </span>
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
                <span className="text-base font-bold tracking-tight text-[#760009]">
                  TaskFlow
                </span>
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
              </div>
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 py-2 border-b border-[#e2e2e2] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="md:hidden"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu aria-hidden="true" className="h-4 w-4" />
              </Button>
              <span className="text-sm font-semibold text-[#1a1c1e] md:hidden">
                TaskFlow
              </span>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-3">
              {headerActions}
              <div className="flex items-center gap-2 text-sm">
                <span className="break-all font-medium text-[#1a1c1e]">
                  {userName}
                </span>
                <Badge variant="neutral">{role}</Badge>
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
