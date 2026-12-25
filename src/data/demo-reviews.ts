import type { Visit } from "@/features/calendar/visit";
import type { Opinion, Stars } from "@/features/reviews/review";
import type { Category } from "@/features/salon/category";

export type DemoVisit = Omit<Visit, "id"> & { review?: Opinion & { reply?: string } };

type Line = readonly [stars: Stars, text: string, reply?: string];

const ABOUT_KIND: Record<Category, readonly Line[]> = {
  barber: [
    [5, "Broda równa jak nigdy, a gorący ręcznik to najlepsza część wizyty."],
    [5, "Mówię „jak ostatnio” i wychodzi dokładnie jak ostatnio."],
    [4, "Świetne cięcie, tylko muzyka mogłaby być ciszej.", "Dzięki! Ściszyliśmy, znowu słychać nożyczki."],
  ],
  hairdresser: [
    [5, "Najpierw rozmowa, potem nożyczki. Fryzura układa się sama nawet po myciu."],
    [5, "Kolor wyszedł dokładnie taki, jak na zdjęciu w telefonie."],
    [4, "Bardzo dobre strzyżenie. Suszenie trochę w pośpiechu.", "Dziękujemy. Dodaliśmy kwadrans na suszenie."],
  ],
  beauty: [
    [5, "Dokładne wyjaśnienie, co i po co. Skóra spokojna już następnego dnia."],
    [5, "Efekt naturalny, dokładnie o to chodziło."],
    [4, "Zabieg super, w poczekalni przydałoby się drugie krzesło.", "Drugie krzesło już stoi. Dziękujemy!"],
  ],
  nails: [
    [5, "Trzeci tydzień i ani jednego odprysku."],
    [5, "Narzędzia otwierane przy mnie, wszystko czyste."],
    [4, "Ładnie i równo, wybór kolorów aż za duży."],
  ],
  massage: [
    [5, "Po godzinie znowu mogę obrócić głowę w obie strony."],
    [5, "Cisza, ciepło i nikt nie zagaduje. Polecam po długiej trasie."],
    [4, "Mocny masaż, dokładnie taki, jak trzeba. Tylko w stopy było chłodno.", "Przy leżance czeka już ciepły koc."],
  ],
};

const ABOUT_ANY: readonly Line[] = [
  [5, "Wejście punktualnie, wyjście punktualnie. Tak powinno być wszędzie."],
  [5, "Termin znaleziony wieczorem, wizyta następnego dnia rano."],
  [4, "Miło i konkretnie. Wracam za miesiąc."],
  [5, "Trzeba było przełożyć wizytę i nikt nie robił problemu."],
  [3, "Efekt w porządku, ale z dziesięć minut czekania.", "Przepraszamy za czekanie. Poprzednia wizyta się przedłużyła."],
  [5, "Pierwszy raz z polecenia, na pewno nie ostatni."],
  [4, "Dobra robota w uczciwej cenie."],
  [5, "Pełne skupienie na kliencie, zero telefonów w trakcie."],
  [2, "Trudno znaleźć wejście, a na miejscu trochę nerwowo.", "Przykro nam. Wejście jest od podwórza, wisi tam już tablica."],
];

const NO_WORDS: readonly Line[] = [
  [5, ""],
  [5, ""],
  [4, ""],
];
const LINES_ABOUT_ANY = 4;
const MOST_REVIEWS = 10;

function opinionsFor(category: Category, salonIndex: number) {
  const shared = Array.from(
    { length: LINES_ABOUT_ANY },
    (_, index) => ABOUT_ANY[(salonIndex * 2 + index) % ABOUT_ANY.length],
  );
  const lines = ABOUT_KIND[category].flatMap((line, index) => [
    line,
    shared[index],
    NO_WORDS[index],
  ]);

  return [...lines, ...shared.slice(ABOUT_KIND[category].length)]
    .slice(0, MOST_REVIEWS - (salonIndex % 4))
    .map(([stars, text, reply]) => ({ stars, text, reply }));
}

type Reviewed = { category: Category; salonIndex: number; every: number };

export function withReviews(
  visits: readonly DemoVisit[],
  { category, salonIndex, every }: Reviewed,
): DemoVisit[] {
  const opinions = opinionsFor(category, salonIndex);

  return visits.map((visit, index) => {
    const beforeLatest = visits.length - 2 - index;
    const review = beforeLatest % every === 0 ? opinions[beforeLatest / every] : undefined;

    return review ? { ...visit, review } : visit;
  });
}
