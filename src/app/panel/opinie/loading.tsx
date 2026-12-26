import { Shapes } from "@/components/loading";
import { PanelLoading } from "@/components/panel-loading";

export default function ReviewsLoading() {
  return (
    <PanelLoading label="Wczytuję opinie…" title="Opinie">
      <div className="flex flex-col gap-4 rounded-[10px] bg-white px-6 py-5">
        <Shapes count={4} className="h-[110px]" />
      </div>
    </PanelLoading>
  );
}
