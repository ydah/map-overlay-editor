import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ToolButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  icon: ReactNode;
  label: string;
};

export const ToolButton = ({ active = false, icon, label, className, ...props }: ToolButtonProps) => (
  <button
    {...props}
    className={[
      'flex min-w-[84px] items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition',
      active
        ? 'border-transparent bg-[var(--app-accent)] text-white shadow-lg shadow-teal-900/20'
        : 'border-[color:var(--app-border)] bg-white/60 text-[color:var(--app-text)] hover:border-[color:var(--app-border-strong)] hover:bg-white/80 dark:bg-slate-900/60 dark:hover:bg-slate-900/90',
      className,
    ]
      .filter(Boolean)
      .join(' ')}
    type={props.type ?? 'button'}
  >
    <span className="flex h-4 w-4 items-center justify-center">{icon}</span>
    <span>{label}</span>
  </button>
);
