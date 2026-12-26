import type { ReactNode } from "react";

type StageHeadingProps = { heading: string; lead: string };

export function StageHeading({ heading, lead }: StageHeadingProps) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="display text-[40px] leading-none tracking-[-0.03em] md:text-[56px]">
        {heading}
      </h1>
      <p className="text-[17px] text-pretty text-muted">{lead}</p>
    </div>
  );
}

export function StageFrame({ children, ...text }: StageHeadingProps & { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-5 pt-4 pb-12 md:px-6 md:pt-6">
      <StageHeading {...text} />
      {children}
    </main>
  );
}
