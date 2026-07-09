import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import { Toaster } from '@/components/ui/Toaster';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'TaskFlow — Modern Project Management',
    template: '%s | TaskFlow',
  },
  description:
    'TaskFlow is a production-grade project management platform with Kanban boards, real-time collaboration, and advanced task tracking.',
  keywords: ['project management', 'kanban', 'tasks', 'productivity', 'collaboration'],
  authors: [{ name: 'TaskFlow Team' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: 'TaskFlow — Modern Project Management',
    description: 'Streamline your workflow with TaskFlow',
    siteName: 'TaskFlow',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
