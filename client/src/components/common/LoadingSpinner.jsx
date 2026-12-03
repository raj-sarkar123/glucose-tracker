import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ size = 'md', label = 'Loading...' }) {
  const sizeClass = {
    sm: 'h-4 w-4',
    md: 'h-7 w-7',
    lg: 'h-10 w-10',
  }[size] || 'h-7 w-7';

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-6 text-slate-500" role="status">
      <Loader2 className={`${sizeClass} animate-spin text-sky-600`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
