import { LoadingScreen, Shape, Shapes } from "@/components/loading";
import { PRODUCT_NAME } from "@/data/salon";

export default function AccountLoading() {
  return (
    <LoadingScreen label="Wczytuję Twoje wizyty…" className="mx-auto max-w-[1200px] px-5 pb-14 md:px-6">
      <div className="display py-5 text-[24px] leading-[44px] tracking-[-0.03em]">{PRODUCT_NAME}</div>
      <div className="flex flex-wrap items-end justify-between gap-6 pt-4">
        <div className="flex flex-col gap-3">
          <p className="display text-[44px] leading-none tracking-[-0.03em] md:text-[56px]">
            Moje wizyty
          </p>
          <Shape className="h-5 w-[220px]" />
        </div>
        <Shape className="h-14 w-[190px]" />
      </div>
      <Shape className="mt-12 h-6 w-[130px]" />
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Shapes count={3} className="h-[300px] rounded-[28px_28px_4px_4px]" />
      </div>
    </LoadingScreen>
  );
}
