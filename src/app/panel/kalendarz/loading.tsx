import { Shape, Shapes } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function CalendarLoading() {
  return (
    <PanelLoading label="Wczytuję kalendarz…">
      <div className="flex flex-wrap items-start gap-6">
        <div className="grid min-w-0 flex-[999_1_620px] grid-cols-3 gap-2 rounded-[10px] bg-white p-5">
          <Shapes count={12} className="h-[110px]" />
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <Shape className="h-[136px] rounded-[10px]" />
          <Shape className="h-[88px] rounded-[10px]" />
        </div>
      </div>
    </PanelLoading>
  );
}
