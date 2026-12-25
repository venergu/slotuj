export function Reply({ text }: { text: string }) {
  return (
    <div className="flex max-w-[60ch] flex-col gap-1 rounded-[4px_10px_10px_10px] bg-booked px-4 py-3">
      <strong className="text-[15px]">Odpowiedź salonu</strong>
      <p className="text-pretty break-words whitespace-pre-line">{text}</p>
    </div>
  );
}
