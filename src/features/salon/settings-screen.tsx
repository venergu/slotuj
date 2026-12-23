"use client";

import { useState, type ReactNode } from "react";
import { Notice } from "@/components/notice";
import { CardHeading, PanelHeading } from "@/components/panel-heading";
import { useSaved } from "@/lib/use-saved";
import {
  dismissMember,
  invite,
  saveMember,
  saveSalon,
  setPublished,
  takeAccess,
  withdrawInvite,
} from "./actions";
import { Publication } from "./publication";
import { SalonDetailsForm } from "./salon-details-form";
import type { SalonSettings } from "./settings";
import { TeamCard } from "./team-card";

type SettingsScreenProps = { settings: SalonSettings; shared: boolean; password: ReactNode };

export function SettingsScreen({ settings, shared, password }: SettingsScreenProps) {
  const { data, problem, pending, save, clearProblem } = useSaved(settings);
  const [note, setNote] = useState<string | null>(null);

  function forgetResult() {
    setNote(null);
    clearProblem();
  }

  function publish(published: boolean) {
    setNote(null);
    save(
      () => setPublished(published),
      () => setNote(published ? "Salon jest już w katalogu." : "Salon ukryty. Umówione wizyty zostają."),
    );
  }

  return (
    <>
      <PanelHeading title={data.info.name} />
      <Publication settings={data} shared={shared} pending={pending} onPublish={publish} />
      <div role="status" className="empty:hidden">
        {problem && <Notice tone="bad">{problem}</Notice>}
        {note && !problem && <Notice tone="good">{note}</Notice>}
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <TeamCard
          plan={data.plan}
          access={data.access}
          shared={shared}
          pending={pending}
          onStartEditing={forgetResult}
          onSave={(id, values, onSaved) => {
            setNote(null);
            save(
              () => saveMember(id, values),
              () => {
                onSaved();
                setNote("Zespół zapisany.");
              },
            );
          }}
          onRemove={(id, onSaved) => {
            setNote(null);
            save(
              () => dismissMember(id),
              () => {
                onSaved();
                setNote("Osoba usunięta z zespołu.");
              },
            );
          }}
          onInvite={(id, onReady) => {
            setNote(null);
            save(
              () => invite(id),
              ({ link }) => link && onReady(link),
            );
          }}
          onWithdraw={(id, onDone) => {
            setNote(null);
            save(
              () => withdrawInvite(id),
              () => {
                onDone();
                setNote("Zaproszenie wycofane. Stary link już nie działa.");
              },
            );
          }}
          onRevoke={(id, onDone) => {
            setNote(null);
            save(
              () => takeAccess(id),
              () => {
                onDone();
                setNote("Dostęp odebrany.");
              },
            );
          }}
        />
        <div className="flex min-w-0 flex-[1_1_min(340px,100%)] flex-col gap-6">
          <SalonDetailsForm
            info={data.info}
            shared={shared}
            pending={pending}
            onSave={(values) => {
              setNote(null);
              save(
                () => saveSalon(values),
                () => setNote("Dane salonu zapisane."),
              );
            }}
          />
          {!shared && (
            <section className="flex flex-col gap-[18px] rounded-[10px] bg-white p-6">
              <CardHeading>Hasło</CardHeading>
              {password}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
