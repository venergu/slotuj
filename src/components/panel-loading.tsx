import type { ReactNode } from "react";
import { LoadingScreen, Shape } from "./loading";

type PanelLoadingProps = { label: string; title?: string; children: ReactNode };

export function PanelLoading({ label, title, children }: PanelLoadingProps) {
  return (
    <LoadingScreen label={label} className="flex flex-col gap-5">
      <div className="flex min-h-12 items-center justify-between gap-8">
        {title ? (
          <p className="display text-[40px] leading-none tracking-[-0.03em]">{title}</p>
        ) : (
          <Shape className="h-10 w-[300px]" />
        )}
        <Shape className="h-11 w-[260px]" />
      </div>
      {children}
    </LoadingScreen>
  );
}
