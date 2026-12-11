import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { Flash } from "@/components/Flash";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getSettings } from "@/lib/settings";
import { EventForm } from "@/app/admin/(panel)/events/EventForm";
import { saveOrgEventAction } from "../../../actions";

export const metadata = { title: "Nouvel événement" };

export default async function NewOrgEventPage({ searchParams }: { searchParams: { err?: string } }) {
  const [o, settings] = await Promise.all([requireOrganizer(), getSettings()]);
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Nouvel événement"
        back={<Link href="/espace/events" className="font-medium text-slate-500 hover:text-brand">← Mes événements</Link>}
        description="Renseignez l'événement ; vous ajouterez vos types de tickets juste après."
      />
      <Flash err={searchParams.err} />
      <EventForm action={saveOrgEventAction} organizer={{ orgName: o.orgName, reviewRequired: settings.organizers_review_events === "true" }} />
    </div>
  );
}
