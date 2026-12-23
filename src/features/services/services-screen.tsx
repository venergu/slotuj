"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import { PanelHeading } from "@/components/panel-heading";
import { firstNameOf } from "@/lib/names";
import { useSaved } from "@/lib/use-saved";
import { nameOf, type Service, type TeamMember } from "../salon/plan";
import { removeService, saveService, toggleOnline } from "./actions";
import type { ServiceForm } from "./catalog";
import { ServiceEditor } from "./service-editor";

const NEW_SERVICE = "new";

type ServicesScreenProps = { team: readonly TeamMember[]; services: readonly Service[] };

export function ServicesScreen({ team, services }: ServicesScreenProps) {
  const { data: catalog, problem, pending, save, clearProblem } = useSaved(services);
  const [editedId, setEditedId] = useState((services[1] ?? services[0])?.id ?? NEW_SERVICE);
  const [savedNow, setSavedNow] = useState(false);
  const edited = catalog.find(({ id }) => id === editedId) ?? null;

  function startEditing(id: string) {
    setEditedId(id);
    forgetResult();
  }

  function forgetResult() {
    setSavedNow(false);
    clearProblem();
  }

  function submit(form: ServiceForm) {
    forgetResult();
    save(
      () => saveService(edited?.id ?? null, form),
      ({ id }) => {
        setEditedId(id ?? NEW_SERVICE);
        setSavedNow(true);
      },
    );
  }

  function remove(id: string) {
    forgetResult();
    save(
      () => removeService(id),
      ({ saved }) => setEditedId(saved[0]?.id ?? NEW_SERVICE),
    );
  }

  function changeOnline({ id, online }: Service) {
    forgetResult();
    save(() => toggleOnline(id, !online));
  }

  return (
    <>
      <PanelHeading title="Usługi">
        <button
          type="button"
          onClick={() => startEditing(NEW_SERVICE)}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          Dodaj usługę
        </button>
      </PanelHeading>
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_620px] overflow-x-auto">
          <ServicesTable
            team={team}
            catalog={catalog}
            editedId={editedId}
            pending={pending}
            onEdit={startEditing}
            onToggleOnline={changeOnline}
          />
        </div>
        <ServiceEditor
          key={editedId}
          team={team}
          service={edited}
          problem={problem}
          savedNow={savedNow}
          pending={pending}
          onEdit={forgetResult}
          onSave={submit}
          onRemove={remove}
        />
      </div>
    </>
  );
}

type ServicesTableProps = {
  team: readonly TeamMember[];
  catalog: readonly Service[];
  editedId: string;
  pending: boolean;
  onEdit: (id: string) => void;
  onToggleOnline: (service: Service) => void;
};

const COLUMNS = [
  { label: "Usługa", look: "w-[26%] text-left" },
  { label: "Czas", look: "w-[12%] text-right" },
  { label: "Cena", look: "w-[12%] text-right" },
  { label: "Zaliczka", look: "w-[13%] text-right" },
  { label: "Kto wykonuje", look: "w-[23%] text-left" },
  { label: "Online", look: "w-[14%] text-left" },
] as const;

function ServicesTable(props: ServicesTableProps) {
  const { team, catalog, editedId, pending, onEdit, onToggleOnline } = props;
  const cell = "border-b border-line-soft px-5 py-[18px] group-last:border-b-0";
  const number = `${cell} text-right tabular-nums`;

  return (
    <table className="w-full min-w-[780px] border-separate border-spacing-0 overflow-clip rounded-[10px] bg-white">
      <thead>
        <tr>
          {COLUMNS.map(({ label, look }) => (
            <th
              key={label}
              scope="col"
              className={`${look} border-b-[1.5px] border-line-strong px-5 py-4 text-[15px] font-semibold text-muted`}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {catalog.length === 0 && (
          <tr>
            <td colSpan={COLUMNS.length} className="px-5 py-[18px] text-muted">
              Cennik jest pusty. Dodaj pierwszą usługę w formularzu, a potem włącz ją online.
            </td>
          </tr>
        )}
        {catalog.map((service) => (
          <tr key={service.id} className={`group ${service.id === editedId ? "bg-tint" : ""}`}>
            <th scope="row" className={`${cell} text-left`}>
              <a
                href="#edycja"
                onClick={() => onEdit(service.id)}
                className="text-[17px] font-bold underline underline-offset-[3px] hover:text-[#2c5f5a]"
              >
                {service.name}
              </a>
            </th>
            <td className={number}>{service.minutes} min</td>
            <td className={number}>{service.price} zł</td>
            <td className={number}>{service.deposit ? `${service.deposit} zł` : "brak"}</td>
            <td className={cell}>{service.staff.map((id) => firstNameOf(nameOf(team, id))).join(", ")}</td>
            <td className={cell}>
              <input
                type="checkbox"
                aria-label={`${service.name}: rezerwacja online`}
                checked={service.online}
                disabled={pending}
                onChange={() => onToggleOnline(service)}
                className="relative h-7 w-12 cursor-pointer appearance-none rounded-[14px] bg-line-strong align-middle after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white checked:bg-wall checked:after:left-6 checked:after:bg-lamp"
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
