import Link from "next/link";
import type { ReactNode } from "react";
import { PRODUCT_NAME } from "@/data/salon";

export function SiteHeader({ children }: { children: ReactNode }) {
  return (
    <header className="bg-wall text-white">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-5 py-4 md:px-6">
        <Link href="/" className="display flex items-center gap-2.5 text-[24px] tracking-[-0.03em]">
          <span aria-hidden="true" className="h-[22px] w-[18px] rounded-[9px_9px_2px_2px] bg-lamp" />
          {PRODUCT_NAME}
        </Link>
        {children}
      </div>
    </header>
  );
}
