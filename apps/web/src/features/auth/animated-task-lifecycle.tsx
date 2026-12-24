'use client';

import {
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Pause,
  Play,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useDocumentVisibility } from '../../hooks/use-document-visibility';
import styles from './animated-task-lifecycle.module.css';

const stages = [
  { label: 'Assigned', Icon: ClipboardList },
  { label: 'In Progress', Icon: Clock },
  { label: 'Under Review', Icon: ClipboardCheck },
  { label: 'Completed', Icon: CircleCheck },
] as const;

export function AnimatedTaskLifecycle() {
  const visible = useDocumentVisibility();
  const [paused, setPaused] = useState(false);
  return (
    <figure className={styles.figure} data-paused={paused || !visible}>
      <ol aria-label="Task lifecycle" className="grid grid-cols-4">
        {stages.map(({ label, Icon }, index) => (
          <li
            key={label}
            className={styles.stage}
            style={{ '--delay': `${index * 2}s` } as CSSProperties}
          >
            <span className={styles.tile}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-6 flex items-center justify-center gap-2 text-sm text-white/80">
        From assignment to completion.
        <button
          type="button"
          className={styles.control}
          onClick={() => setPaused(!paused)}
          aria-label={
            paused
              ? 'Resume task lifecycle animation'
              : 'Pause task lifecycle animation'
          }
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </figcaption>
    </figure>
  );
}
