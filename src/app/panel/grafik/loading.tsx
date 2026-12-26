import { Shape, Shapes } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function ScheduleLoading() {
  return (
    <PanelLoading label="Wczytuję grafik…">
      <div className="grid grid-cols-7 gap-2 rounded-[10px] bg-white p-5">
        <Shapes count={21} className="h-[84px]" />
      </div>
      <Shape className="h-[180px] rounded-[10px]" />
    </PanelLoading>
  );
}
