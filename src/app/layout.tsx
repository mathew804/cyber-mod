import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import 'highlight.js/styles/github-dark.css';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'CYBER MOD — Your AI Cybersecurity Command Center',
    template: '%s · CYBER MOD'
  },
  description:
    'CYBER MOD is an AI-powered ethical hacking learning and cybersecurity assistant platform. Learn cybersecurity, automate defensive intelligence, and defend the digital world.',
  applicationName: 'CYBER MOD',
  keywords: ['cybersecurity', 'ethical hacking', 'AI security assistant', 'blue team', 'OWASP', 'Nmap', 'security training'],
  authors: [{ name: 'CYBER MOD' }],
  openGraph: {
    title: 'CYBER MOD — Your AI Cybersecurity Command Center',
    description: 'Learn Cybersecurity. Automate Intelligence. Defend the Digital World.',
    siteName: 'CYBER MOD',
    type: 'website'
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: '#040806',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
