import type { ReactNode } from "react";

type PanelHeadingProps = { title: string; children?: ReactNode };

export function PanelHeading({ title, children }: PanelHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <h1 className="display text-[40px] leading-none tracking-[-0.03em]">{title}</h1>
      {children}
    </div>
  );
}

export function CardHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="display text-[24px] leading-[1.1] tracking-[-0.02em]">{children}</h2>
  );
}
