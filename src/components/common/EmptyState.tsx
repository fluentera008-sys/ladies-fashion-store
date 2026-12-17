import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface Props {
  icon?: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}

export default function EmptyState({ icon, title, description, actionLabel, actionTo }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-600/15 text-amber-500 mb-5">
        {icon}
      </div>
      <h2 className="font-serif text-2xl text-cream-50">{title}</h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-400 leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-7 inline-block rounded-full bg-cream-50 px-8 py-3 text-xs uppercase tracking-widest text-neutral-900 transition-colors hover:bg-amber-600 hover:text-white"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
