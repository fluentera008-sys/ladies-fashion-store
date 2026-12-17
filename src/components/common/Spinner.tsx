import { Loader2 } from 'lucide-react';

export default function Spinner({ label, full = true }: { label?: string; full?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${full ? 'py-24' : 'py-8'}`}>
      <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      {label && <p className="text-sm text-neutral-400">{label}</p>}
    </div>
  );
}
