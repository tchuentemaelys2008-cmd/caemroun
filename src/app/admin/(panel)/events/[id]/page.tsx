import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketsEditor } from "@/components/admin/TicketsEditor";
import { PageHeader, Pill, Section } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Flash } from "@/components/Flash";
import { db } from "@/lib/db";
import { releaseExpiredOrders } from "@/lib/orders";
import { approveEventAction, deleteEventAction, deleteTicketTypeAction, rejectEventAction, saveTicketTypeAction } from "@/app/admin/actions";
import { EventForm } from "../EventForm";

export const metadata = { title: "Modifier l'événement" };

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { ok?: string; err?: string };
}) {
  await releaseExpiredOrders();
  const [event, badges] = await Promise.all([
    db.event.findUnique({
      where: { id: params.id },
      include: { organizer: true, badges: { select: { id: true } }, ticketTypes: { orderBy: [{ position: "asc" }, { price: "asc" }], include: { badges: { select: { id: true } } } } },
    }),
    db.badge.findMany({ orderBy: [{ position: "asc" }, { createdAt: "asc" }] }),
  ]);
  if (!event) notFound();

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader
        title={event.title}
        back={<Link href="/admin/events" className="font-medium text-slate-500 hover:text-brand">← Événements</Link>}
        actions={
          <>
            <Pill tone={event.published ? "green" : "gray"}>{event.published ? "Publié" : "Brouillon"}</Pill>
            <Link href={`/events/${event.slug}`} target="_blank" className="btn btn-ghost">Voir la page publique ↗</Link>
          </>
        }
      />

      <Flash ok={searchParams.ok} err={searchParams.err} />

      {event.organizer && (
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px]">
            Événement de l'organisateur{" "}
            <Link href={`/admin/organizers/${event.organizer.id}`} className="font-semibold text-brand hover:underline">{event.organizer.orgName}</Link>
          </p>
          {event.submittedAt && !event.published && <Pill tone="amber">En attente de validation</Pill>}
        </div>
      )}

      {event.submittedAt && !event.published && (
        <div className="card border-amber-200 bg-amber-50/50">
          <h2 className="text-[14px] font-semibold">Validation demandée</h2>
          <p className="mt-1 text-[13px] text-slate-600">Relisez l'événement et ses tickets ci-dessous, puis publiez-le ou refusez-le avec un motif.</p>
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <form action={approveEventAction}>
              <input type="hidden" name="id" value={event.id} />
              <button className="btn btn-primary">Valider et publier</button>
            </form>
            <form action={rejectEventAction} className="flex min-w-[260px] flex-1 gap-2">
              <input type="hidden" name="id" value={event.id} />
              <input name="reason" required minLength={5} placeholder="Motif du refus (vu par l'organisateur)" className="input" />
              <button className="btn btn-danger shrink-0">Refuser</button>
            </form>
          </div>
        </div>
      )}

      <Section
        title="Tickets et disponibilité"
        description="Nombre de pass, prix, badges et dates de vente. « Places limitées » apparaît sous 30 % restant, « Bientôt épuisé » sous 10 %, « Sold out » à 0 ou si vous forcez."
      >
        <TicketsEditor eventId={event.id} tickets={event.ticketTypes} badges={badges} saveAction={saveTicketTypeAction} deleteAction={deleteTicketTypeAction} />
      </Section>

      <hr className="border-slate-200" />

      <EventForm event={event} badges={badges} />

      <Section title="Zone sensible">
        <div className="card border-red-200">
          <p className="text-[13px] text-slate-500">La suppression est impossible si l'événement a déjà des commandes (dépubliez-le plutôt).</p>
          <form action={deleteEventAction} className="mt-3">
            <input type="hidden" name="id" value={event.id} />
            <ConfirmButton message="Supprimer définitivement cet événement et ses tickets ?" className="btn btn-danger">
              Supprimer l'événement
            </ConfirmButton>
          </form>
        </div>
      </Section>
    </div>
  );
}

