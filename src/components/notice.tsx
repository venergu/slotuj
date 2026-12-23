import type { ReactNode } from "react";

type NoticeProps = {
  tone: "good" | "bad";
  children: ReactNode;
  action?: ReactNode;
};

export function Notice({ tone, children, action }: NoticeProps) {
  const background = tone === "good" ? "bg-booked" : "bg-alarm-soft";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-[10px] px-5 py-4 text-ink ${background}`}
    >
      <span className="font-semibold">{children}</span>
      {action}
    </div>
  );
}
