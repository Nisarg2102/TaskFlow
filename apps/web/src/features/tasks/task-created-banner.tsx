'use client';

import type { TaskResource } from '@tasky/contracts';
import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { displayIdentifier } from '../../lib/display-identifiers';
import styles from './task-created-banner.module.css';

function TaskSummary({ text }: { text: string }) {
  const line = useRef<HTMLSpanElement>(null);
  const [clipped, setClipped] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = line.current;
    if (!el || expanded) return;
    const observer = new ResizeObserver(() => {
      if (el.isConnected) setClipped(el.scrollWidth > el.clientWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [clipped, expanded, text]);

  const summary = (
    <span
      ref={line}
      className={expanded ? 'block [overflow-wrap:anywhere]' : 'block truncate'}
    >
      {text}
    </span>
  );
  return clipped ? (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
      className="block min-h-6 w-full text-left underline decoration-dotted underline-offset-2"
      title={text}
    >
      {summary}
    </button>
  ) : (
    summary
  );
}

export function TaskCreatedBanner({ task }: { task: TaskResource | null }) {
  const banner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (task) banner.current?.scrollIntoView({ block: 'nearest' });
  }, [task]);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={task ? undefined : 'sr-only'}
    >
      {task && (
        <div
          key={task.id}
          ref={banner}
          className={`${styles.banner} flex scroll-mt-16 flex-wrap items-center gap-3 rounded-lg border border-[#E5E7EB] bg-[var(--bg-card)] px-4 py-3.5`}
        >
          <div className="flex min-w-0 flex-[1_1_16rem] items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#E8F5EC] text-[#21834B]">
              <Check aria-hidden="true" size={20} strokeWidth={2.5} />
            </span>
            <div className="min-w-0 flex-1 text-xs text-[var(--text-muted)]">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Task created successfully
              </p>
              <TaskSummary
                text={`${displayIdentifier(task.taskId)} · ${task.entityName} · ${task.title}`}
              />
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-3 text-sm font-medium">
            <Link
              href="/task-log"
              className="inline-flex min-h-9 items-center text-[#800020] hover:underline"
            >
              Task Log
            </Link>
            <Link
              href={`/tasks/${task.id}`}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#800020] px-3 text-white hover:bg-[#65001a]"
            >
              View Task <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
