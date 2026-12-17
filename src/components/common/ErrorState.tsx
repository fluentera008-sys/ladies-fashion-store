import { AlertTriangle } from 'lucide-react';

export default function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-950/60 text-red-400 mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h2 className="font-serif text-xl text-cream-50">Something went wrong</h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-400">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-6 rounded-full bg-cream-50 px-7 py-2.5 text-xs uppercase tracking-widest text-neutral-900 hover:bg-amber-600 hover:text-white transition-colors">
          Try Again
        </button>
      )}
    </div>
  );
}
