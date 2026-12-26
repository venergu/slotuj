import { Shapes } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function ServicesLoading() {
  return (
    <PanelLoading label="Wczytuję usługi…" title="Usługi">
      <div className="flex flex-col gap-3 rounded-[10px] bg-white p-5">
        <Shapes count={6} className="h-14" />
      </div>
    </PanelLoading>
  );
}
