'use client';

import type { EmployeeRole } from '@tasky/contracts';
import {
  MessageCircle,
  Bell,
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  PlusSquare,
  UserCheck,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useChatCounts } from '../../features/chat/chat-state';
import Link from 'next/link';

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: LucideIcon;
  readonly allowedRoles: readonly EmployeeRole[];
}

export const APP_NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'generate-task',
    label: 'Generate Task',
    href: '/generate-task',
    icon: PlusSquare,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'my-tasks',
    label: 'My Tasks',
    href: '/my-tasks',
    icon: CheckSquare,
    allowedRoles: ['HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'task-log',
    label: 'Task Log',
    href: '/task-log',
    icon: ClipboardList,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'request-log',
    label: 'Request Log',
    href: '/request-log',
    icon: UserCheck,
    allowedRoles: ['ADMIN', 'HEAD'],
  },
  {
    id: 'employee-management',
    label: 'Employee Management',
    href: '/employee-management',
    icon: Users,
    allowedRoles: ['ADMIN', 'HEAD'],
  },
  {
    id: 'chat',
    label: 'Chat',
    href: '/chat',
    icon: MessageCircle,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    href: '/notifications',
    icon: Bell,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
  {
    id: 'profile',
    label: 'Profile',
    href: '/profile',
    icon: UserCircle,
    allowedRoles: ['ADMIN', 'HEAD', 'HOD', 'MEMBER'],
  },
];

export function getNavigationItemsForRole(
  role: EmployeeRole,
): readonly NavigationItem[] {
  return APP_NAVIGATION_ITEMS.filter((item) =>
    item.allowedRoles.includes(role),
  );
}

export function RoleNavigation({
  role,
  currentPath,
  collapsed = false,
  onNavigate,
}: {
  readonly role: EmployeeRole;
  readonly currentPath?: string;
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
}) {
  const { total } = useChatCounts();
  const items = getNavigationItemsForRole(role);

  return (
    <nav
      aria-label="Primary navigation"
      className="flex flex-col gap-1 px-2 py-3"
    >
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isCurrent =
            currentPath !== undefined &&
            (currentPath === item.href ||
              currentPath.startsWith(`${item.href}/`));

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isCurrent ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`relative flex min-h-[40px] items-center gap-3 rounded-[4px] px-3 py-2 text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-[#760009] text-white'
                    : 'text-[#1a1c1e] hover:bg-slate-100'
                }`}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className={collapsed ? 'visually-hidden' : 'truncate'}>
                  {item.label}
                </span>
                {item.id === 'chat' && total > 0 ? (
                  <span
                    className={`rounded-full border border-white bg-[#760009] px-1.5 text-xs text-white ${collapsed ? 'absolute right-0 top-0' : 'ml-auto'}`}
                    aria-label={total + ' unread messages'}
                  >
                    {total}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
