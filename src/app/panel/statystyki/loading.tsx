import { Shape, WaitingWindows } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function StatsLoading() {
  return (
    <PanelLoading label="Liczę przychody…">
      <div className="flex h-[400px] items-end gap-2 rounded-[10px] bg-white px-7 py-6">
        <Shape className="h-1/3 flex-1" />
        <Shape className="h-2/3 flex-1" />
        <Shape className="h-1/2 flex-1" />
        <Shape className="h-4/5 flex-1" />
        <Shape className="h-1/2 flex-1" />
        <Shape className="h-3/4 flex-1" />
        <Shape className="h-1/4 flex-1" />
        <Shape className="h-3/5 flex-1" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Shape className="h-[340px] rounded-[10px]" />
        <WaitingWindows
          columns={8}
          rows={6}
          className="gap-2 rounded-[10px] bg-wall p-7"
          windowClassName="h-10 rounded-[6px_6px_2px_2px]"
        />
      </div>
    </PanelLoading>
  );
}
