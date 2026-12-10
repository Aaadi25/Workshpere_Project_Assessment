import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = { title: { default: 'WorkSphere', template: '%s · WorkSphere' }, description: 'Plan, assign and track work across your organization.' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="bg-slate-50 text-slate-900 antialiased"><Providers>{children}</Providers></body></html>;
}
