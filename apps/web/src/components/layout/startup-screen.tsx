'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './startup-screen.module.css';

export function StartupScreen() {
  const [finished, setFinished] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // CSS starts on first paint, even if the client hydrates after the fade.
    if (
      overlay.current &&
      getComputedStyle(overlay.current).visibility === 'hidden'
    ) {
      setFinished(true);
    }
  }, []);

  if (finished) return null;
  return (
    <div
      ref={overlay}
      className={styles.screen}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setFinished(true);
      }}
    >
      <div className={styles.brand}>
        <div className={styles.wordmark}>TaskFlow</div>
        <div className={styles.tagline}>Clarity in every task.</div>
      </div>
    </div>
  );
}
