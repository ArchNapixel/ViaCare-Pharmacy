import type { ReactNode } from "react";

interface SectionCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
  noPadding = false,
}: SectionCardProps) {
  return (
    <section
      className={`rounded-xl border border-[#dce7f3] bg-white shadow-xs ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eaf1f8] px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          ) : null}
        </div>
        {action ? <div className="flex items-center gap-2">{action}</div> : null}
      </div>
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}
