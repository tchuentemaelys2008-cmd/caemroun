import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { EventForm } from "../EventForm";

export const metadata = { title: "Nouvel événement" };

export default async function NewEventPage({ searchParams }: { searchParams: { err?: string } }) {
  const badges = await db.badge.findMany({ orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Nouvel événement"
        back={<Link href="/admin/events" className="font-medium text-slate-500 hover:text-brand">← Événements</Link>}
        description="Renseignez l'événement ; vous ajouterez les types de tickets juste après."
      />
      <Flash err={searchParams.err} />
      <EventForm badges={badges} />
    </div>
  );
}
