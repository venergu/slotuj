import type { ReactNode } from "react";

type PlainCardProps = { look: string; title: string; children: ReactNode };

export function PlainCard({ look, title, children }: PlainCardProps) {
  return (
    <div className={`flex flex-col rounded-[10px] border-[1.5px] px-4 py-[9px] leading-[1.3] ${look}`}>
      <strong>{title}</strong>
      <span className="text-[14px]">{children}</span>
    </div>
  );
}
