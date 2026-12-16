import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon ? (
        <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-[#cfe2fc] bg-[#ebf3fe] text-[#1d6fe2]">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
