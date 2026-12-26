import { LoadingScreen, Shape, Shapes } from "@/components/loading";
import { StepBar } from "@/components/step-bar";
import { BOOKING_LABELS } from "@/features/booking/stage";

export default function SalonLoading() {
  return (
    <LoadingScreen label="Otwieram salon…">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-3 md:px-6 md:py-5">
        <Shape className="my-2 h-7 w-[180px]" />
        <Shape className="h-5 w-[120px]" />
      </div>
      <div className="mx-auto max-w-[1200px] px-5 md:px-6">
        <StepBar steps={BOOKING_LABELS.map((label) => ({ label }))} current={0} />
        <Shape className="mt-6 h-10 w-[240px] md:h-14" />
        <Shape className="mt-3 h-5 w-[280px]" />
        <div className="mt-6 grid gap-2.5 md:grid-cols-2">
          <Shapes count={6} className="h-[76px]" />
        </div>
      </div>
    </LoadingScreen>
  );
}
