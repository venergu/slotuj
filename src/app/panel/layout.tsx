import Link from "next/link";
import { Suspense } from "react";
import { PanelNav } from "@/components/panel-nav";
import { PRODUCT_NAME } from "@/data/salon";
import { SignOutButton } from "@/features/account/sign-out-button";
import { findSalonInfo } from "@/server/salon";
import { requireOwner } from "@/server/session";

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <>
      <header className="flex flex-wrap items-center gap-x-10 gap-y-2 bg-wall px-8 py-2.5 text-white">
        <Link href="/" className="display flex items-center gap-2.5 text-[24px] tracking-[-0.03em]">
          <span aria-hidden="true" className="h-[22px] w-[18px] rounded-[9px_9px_2px_2px] bg-lamp" />
          {PRODUCT_NAME}
        </Link>
        <PanelNav />
        <div className="flex items-center gap-5">
          <Suspense>
            <SignedInAs />
          </Suspense>
          <SignOutButton />
        </div>
      </header>
      <main className="flex flex-col gap-5 px-8 pt-6 pb-8">{children}</main>
    </>
  );
}

async function SignedInAs() {
  const { name, salonId } = await requireOwner();
  const salon = await findSalonInfo(salonId);

  return (
    <span className="text-hush">
      {name}, {salon?.name}
    </span>
  );
}
