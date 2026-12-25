import type { ReactNode } from 'react';
import './globals.css';
import { StartupScreen } from '../src/components/layout/startup-screen';
import { Providers } from './providers';

export const metadata = {
  title: 'TaskFlow',
  description: 'Task Assignment and Management Software',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StartupScreen />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
