import { Cornice } from "@/components/cornice";
import { LoadingScreen, Shape, WaitingWindows } from "@/components/loading";

export default function MoveVisitLoading() {
  return (
    <LoadingScreen
      label="Szukam wolnych okienek…"
      className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 pt-6 pb-14 md:flex-row md:flex-wrap md:items-start md:gap-x-14 md:px-6"
    >
      <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-7">
        <Shape className="h-5 w-[110px]" />
        <p className="display text-[44px] leading-none tracking-[-0.03em]">Przełóż wizytę</p>
        <Shape className="h-[72px]" />
        <Shape className="h-[112px]" />
      </div>
      <div className="min-w-0 flex-[1.7_1_min(540px,100%)]">
        <Cornice />
        <WaitingWindows
          columns={6}
          rows={10}
          className="mt-1 gap-[clamp(5px,1vw,10px)] bg-wall px-[clamp(12px,3vw,32px)] py-7"
          windowClassName="h-11 rounded-[7px_7px_2px_2px]"
        />
      </div>
    </LoadingScreen>
  );
}
