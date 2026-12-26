import { LoadingScreen, Shape, Shapes } from "@/components/loading";

export default function MyDayLoading() {
  return (
    <LoadingScreen
      label="Wczytuję Twój dzień…"
      className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-3 px-5 pt-5"
    >
      <Shape className="h-5 w-[200px]" />
      <Shape className="mb-3 h-10 w-[180px]" />
      <Shapes count={6} className="h-[60px]" />
    </LoadingScreen>
  );
}
