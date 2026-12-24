import type { Metadata } from 'next';
import { LabsClient } from '@/components/LabsClient';

export const metadata: Metadata = { title: 'Labs & Projects' };

export default function LabsPage() {
  return <LabsClient />;
}
