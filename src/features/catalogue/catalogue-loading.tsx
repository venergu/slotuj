import { LoadingScreen, Shape, WaitingWindows } from "@/components/loading";

const TILES = [0, 1, 2, 3, 4, 5];

export function CatalogueLoading() {
  return (
    <LoadingScreen label="Szukam wolnych okienek…">
      <div className="bg-wall">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-5 pb-10 md:px-6 md:pb-12">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
            <div className="mt-[30px] h-14 rounded-lg bg-white/10" />
            <div className="mt-[30px] h-14 rounded-lg bg-white/10" />
          </div>
          <div className="h-11 max-w-[560px] rounded-[10px_10px_3px_3px] bg-white/10" />
        </div>
      </div>
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-6">
        <p aria-hidden="true" className="mb-5 font-semibold">
          Szukam wolnych okienek…
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6">
          {TILES.map((tile) => (
            <div key={tile} className="overflow-hidden rounded-[4px_4px_10px_10px] bg-white">
              <WaitingWindows
                columns={6}
                rows={4}
                className="gap-2 bg-wall px-5 pt-6 pb-5"
                windowClassName="h-6 rounded-[6px_6px_2px_2px]"
              />
              <div className="flex flex-col gap-3 p-5">
                <Shape className="h-7 w-3/5" />
                <Shape className="h-5 w-4/5" />
                <Shape className="mt-2 h-[72px]" />
                <Shape className="mt-2 h-12 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </LoadingScreen>
  );
}
