"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import { PanelHeading } from "@/components/panel-heading";
import { STAFF } from "@/data/salon";
import { DEMO_CATALOG, type CatalogService, type ParsedForm } from "./catalog";
import { ServiceEditor } from "./service-editor";

const NEW_SERVICE = "new";

export function ServicesScreen() {
  const [catalog, setCatalog] = useState(DEMO_CATALOG);
  const [editedId, setEditedId] = useState("cutAndBeard");
  const edited = catalog.find(({ id }) => id === editedId) ?? null;

  function save(values: Extract<ParsedForm, { ok: true }>["values"]) {
    if (edited) {
      setCatalog(
        catalog.map((service) => (service.id === edited.id ? { ...service, ...values } : service)),
      );
      return;
    }

    const id = crypto.randomUUID();

    setCatalog([...catalog, { ...values, id, online: false }]);
    setEditedId(id);
  }

  function remove(id: string) {
    const remaining = catalog.filter((service) => service.id !== id);

    setCatalog(remaining);
    setEditedId(remaining[0]?.id ?? NEW_SERVICE);
  }

  function toggleOnline(id: string) {
    setCatalog(
      catalog.map((service) =>
        service.id === id ? { ...service, online: !service.online } : service,
      ),
    );
  }

  return (
    <>
      <PanelHeading title="Usługi">
        <button
          type="button"
          onClick={() => setEditedId(NEW_SERVICE)}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          Dodaj usługę
        </button>
      </PanelHeading>
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_620px] overflow-x-auto">
          <ServicesTable
            catalog={catalog}
            editedId={editedId}
            onEdit={setEditedId}
            onToggleOnline={toggleOnline}
          />
        </div>
        <ServiceEditor key={editedId} service={edited} onSave={save} onRemove={remove} />
      </div>
    </>
  );
}

type ServicesTableProps = {
  catalog: readonly CatalogService[];
  editedId: string;
  onEdit: (id: string) => void;
  onToggleOnline: (id: string) => void;
};

const COLUMNS = [
  { label: "Usługa", look: "w-[26%] text-left" },
  { label: "Czas", look: "w-[12%] text-right" },
  { label: "Cena", look: "w-[12%] text-right" },
  { label: "Zaliczka", look: "w-[13%] text-right" },
  { label: "Kto wykonuje", look: "w-[23%] text-left" },
  { label: "Online", look: "w-[14%] text-left" },
] as const;

function ServicesTable({ catalog, editedId, onEdit, onToggleOnline }: ServicesTableProps) {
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
            <td className={cell}>{service.staff.map((id) => STAFF[id].firstName).join(", ")}</td>
            <td className={cell}>
              <input
                type="checkbox"
                aria-label={`${service.name}: rezerwacja online`}
                checked={service.online}
                onChange={() => onToggleOnline(service.id)}
                className="relative h-7 w-12 cursor-pointer appearance-none rounded-[14px] bg-line-strong align-middle after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white checked:bg-wall checked:after:left-6 checked:after:bg-lamp"
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
