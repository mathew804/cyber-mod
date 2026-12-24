import type { Metadata } from 'next';
import { AutomationClient } from '@/components/AutomationClient';

export const metadata: Metadata = { title: 'Automation Center' };

export default function AutomationPage() {
  return <AutomationClient />;
}
