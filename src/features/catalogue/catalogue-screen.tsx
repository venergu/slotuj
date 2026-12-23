"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import type { IsoDate } from "@/lib/dates";
import { countSalons } from "@/lib/polish";
import { CATEGORIES, CATEGORY_NAME } from "../salon/category";
import {
  citiesOf,
  EVERYWHERE,
  searchCards,
  type CatalogueFilter,
  type SalonCard,
} from "./catalogue";
import { SalonTile } from "./salon-tile";

const NO_FILTER: CatalogueFilter = { text: "", category: "all", city: EVERYWHERE };
const CATEGORY_CHOICES = ["all", ...CATEGORIES] as const;

type CatalogueScreenProps = { cards: readonly SalonCard[]; today: IsoDate };

export function CatalogueScreen({ cards, today }: CatalogueScreenProps) {
  const [filter, setFilter] = useState(NO_FILTER);
  const found = searchCards(cards, filter);

  function change(part: Partial<CatalogueFilter>) {
    setFilter({ ...filter, ...part });
  }

  return (
    <>
      <section aria-label="Szukaj salonu" className="bg-wall text-white">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-5 pb-10 md:px-6 md:pb-12">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
            <label className="flex flex-col gap-1.5 font-semibold">
              Czego szukasz?
              <input
                type="search"
                value={filter.text}
                placeholder="Usługa, salon albo ulica"
                onChange={(event) => change({ text: event.target.value })}
                className="min-h-14 rounded-lg bg-white px-4 text-[17px] font-normal text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-semibold">
              Miasto
              <select
                value={filter.city}
                onChange={(event) => change({ city: event.target.value })}
                className="min-h-14 rounded-lg bg-white px-4 text-[17px] font-normal text-ink"
              >
                <option value={EVERYWHERE}>Wszystkie</option>
                {citiesOf(cards).map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
          </div>
          <div role="group" aria-label="Rodzaj salonu" className="flex flex-wrap gap-2">
            {CATEGORY_CHOICES.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={category === filter.category}
                onClick={() => change({ category })}
                className={`min-h-11 rounded-[10px_10px_3px_3px] px-4 font-semibold ${category === filter.category ? "bg-lamp text-ink" : "bg-white/10 hover:bg-white/20"}`}
              >
                {category === "all" ? "Wszystko" : CATEGORY_NAME[category]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Salony" className="mx-auto max-w-[1200px] px-5 py-10 md:px-6">
        <p role="status" className="mb-5 font-semibold">
          {found.length > 0
            ? `${countSalons(found.length)}, od najbliższego wolnego terminu`
            : "Nic nie pasuje do tego wyszukiwania."}
        </p>
        {found.length === 0 && (
          <button
            type="button"
            onClick={() => setFilter(NO_FILTER)}
            className={buttonClass({ variant: "wall" })}
          >
            Pokaż wszystkie salony
          </button>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6 empty:hidden">
          {found.map((salon) => (
            <SalonTile key={salon.card.salon.id} found={salon} today={today} />
          ))}
        </ul>
      </section>
    </>
  );
}
