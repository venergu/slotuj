import { useState, useTransition } from "react";

const CONNECTION_PROBLEM = "Brak połączenia z serwerem. Zmiana nie została zapisana.";

export type SaveResult<Data> = { problem: string | null; saved: Data };

export function useSaved<Data>(loaded: Data) {
  const [seen, setSeen] = useState(loaded);
  const [data, setData] = useState(loaded);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (seen !== loaded) {
    setSeen(loaded);
    setData(loaded);
  }

  function save<Result extends SaveResult<Data>>(
    request: () => Promise<Result>,
    onSaved?: (result: Result) => void,
  ) {
    setProblem(null);

    startTransition(async () => {
      try {
        const result = await request();

        setData(result.saved);
        setProblem(result.problem);

        if (!result.problem) onSaved?.(result);
      } catch {
        setProblem(CONNECTION_PROBLEM);
      }
    });
  }

  return { data, problem, pending, save, clearProblem: () => setProblem(null) };
}
