import type { Metadata } from 'next';
import { AcademyClient } from '@/components/AcademyClient';

export const metadata: Metadata = { title: 'Learning Academy' };

export default function AcademyPage() {
  return <AcademyClient />;
}
