import { Shape, Shapes } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function SettingsLoading() {
  return (
    <PanelLoading label="Wczytuję salon…">
      <Shape className="h-[96px] rounded-[10px]" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Shapes count={2} className="h-[380px] rounded-[10px]" />
      </div>
    </PanelLoading>
  );
}
