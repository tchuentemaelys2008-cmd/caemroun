import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Pill, Section } from "@/components/admin/ui";
import { TicketsEditor } from "@/components/admin/TicketsEditor";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { releaseExpiredOrders } from "@/lib/orders";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getSettings } from "@/lib/settings";
import { EventForm } from "@/app/admin/(panel)/events/EventForm";
import { deleteOrgEventAction, deleteOrgTicketAction, saveOrgEventAction, saveOrgTicketAction } from "../../../actions";

export const metadata = { title: "Modifier l'événement" };

export default async function EditOrgEventPage({ params, searchParams }: { params: { id: string }; searchParams: { ok?: string; err?: string } }) {
  const [o, settings] = await Promise.all([requireOrganizer(), getSettings()]);
  await releaseExpiredOrders();
  const event = await db.event.findFirst({
    where: { id: params.id, organizerId: o.id },
    include: { badges: { select: { id: true } }, ticketTypes: { orderBy: [{ position: "asc" }, { price: "asc" }] } },
  });
  if (!event) notFound();

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader
        title={event.title}
        back={<Link href="/espace/events" className="font-medium text-slate-500 hover:text-brand">← Mes événements</Link>}
        actions={
          <>
            {event.published ? <Pill tone="green">Publié</Pill> : event.submittedAt ? <Pill tone="amber">En validation</Pill> : <Pill>Brouillon</Pill>}
            {event.published && (
              <Link href={`/events/${event.slug}`} target="_blank" className="btn btn-ghost">Voir la page publique ↗</Link>
            )}
          </>
        }
      />
      <Flash ok={searchParams.ok} err={searchParams.err} />

      <Section title="Tickets et disponibilité" description="Types de pass, prix, quantités et dates de vente. Les étiquettes « Places limitées » et « Bientôt épuisé » s'affichent toutes seules selon le stock.">
        <TicketsEditor eventId={event.id} tickets={event.ticketTypes} saveAction={saveOrgTicketAction} deleteAction={deleteOrgTicketAction} />
      </Section>

      <hr className="border-slate-200" />

      <EventForm event={event} action={saveOrgEventAction} organizer={{ orgName: o.orgName, reviewRequired: settings.organizers_review_events === "true" }} />

      <Section title="Zone sensible">
        <div className="card border-red-200">
          <p className="text-[13px] text-slate-500">La suppression est impossible si l'événement a déjà des commandes (dépubliez-le plutôt).</p>
          <form action={deleteOrgEventAction} className="mt-3">
            <input type="hidden" name="id" value={event.id} />
            <ConfirmButton message="Supprimer définitivement cet événement et ses tickets ?" className="btn btn-danger">Supprimer l'événement</ConfirmButton>
          </form>
        </div>
      </Section>
    </div>
  );
}
