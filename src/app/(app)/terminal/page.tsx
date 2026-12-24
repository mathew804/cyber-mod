import type { Metadata } from 'next';
import { TerminalClient } from '@/components/TerminalClient';

export const metadata: Metadata = { title: 'Terminal Lab' };

export default function TerminalPage() {
  return <TerminalClient />;
}
