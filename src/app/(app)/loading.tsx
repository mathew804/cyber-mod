import { Spinner } from '@/components/ui';

export default function AppLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6" aria-live="polite">
      <Spinner className="h-6 w-6" />
      <p className="text-sm text-slate-400">Loading your workspace…</p>
    </div>
  );
}
