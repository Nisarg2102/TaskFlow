'use client';

import { useEffect, useState } from 'react';

export function useDocumentVisibility(): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    const handleChange = () => {
      setVisible(document.visibilityState === 'visible');
    };

    handleChange();
    document.addEventListener('visibilitychange', handleChange);
    return () => {
      document.removeEventListener('visibilitychange', handleChange);
    };
  }, []);

  return visible;
}
