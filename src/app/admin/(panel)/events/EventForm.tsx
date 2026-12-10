import type { Badge, Event } from "@prisma/client";
import { BadgePicker } from "@/components/admin/BadgePicker";
import { SeoFields } from "@/components/admin/SeoFields";
import { Section } from "@/components/admin/ui";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { toLocalInput } from "@/lib/format";
import { saveEventAction } from "@/app/admin/actions";

type EventWithBadges = Event & { badges: Pick<Badge, "id">[] };

export function EventForm({ event, badges }: { event?: EventWithBadges; badges: Badge[] }) {
  return (
    <form action={saveEventAction} encType="multipart/form-data" className="space-y-8">
      {event && <input type="hidden" name="id" value={event.id} />}

      <Section title="Informations" description="Ce que vos clients voient en haut de la page de l'événement.">
        <div className="card space-y-4">
          <div>
            <label className="label" htmlFor="title">Titre de l'événement</label>
            <input id="title" name="title" required defaultValue={event?.title} className="input" placeholder="Ex : Concert Homecoming" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="startsAt">Date et heure (heure du Cameroun)</label>
              <input id="startsAt" name="startsAt" type="datetime-local" required defaultValue={toLocalInput(event?.startsAt)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="slug">Lien de la page (optionnel)</label>
              <input id="slug" name="slug" defaultValue={event?.slug} className="input" placeholder="généré à partir du titre" />
            </div>
            <div>
              <label className="label" htmlFor="venue">Lieu</label>
              <input id="venue" name="venue" required defaultValue={event?.venue} className="input" placeholder="Palais Polyvalent des Sports" />
            </div>
            <div>
              <label className="label" htmlFor="city">Ville</label>
              <input id="city" name="city" required defaultValue={event?.city} className="input" placeholder="Yaoundé, Cameroun" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="organizerName">Organisateur</label>
              <input id="organizerName" name="organizerName" required defaultValue={event?.organizerName} className="input" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Badges" description="Mettez l'événement en avant : « Promo spéciale », « Soirée de gala »… Les badges se créent dans la page Badges.">
        <div className="card">
          <BadgePicker badges={badges} selected={event?.badges.map((b) => b.id)} />
        </div>
      </Section>

      <Section title="Affiche" description="Image affichée sur l'accueil et en haut de la page. Format paysage recommandé.">
        <div className="card grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="poster">Envoyer une image (3 Mo max)</label>
            <input id="poster" name="poster" type="file" accept="image/*" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="posterUrl">… ou coller un lien</label>
            <input id="posterUrl" name="posterUrl" defaultValue={event?.posterUrl ?? ""} className="input" placeholder="https://…" />
          </div>
        </div>
      </Section>

      <Section title="Contenu" description="Les onglets « Détails » et « Conditions » de la page publique.">
        <div className="card space-y-4">
          <div>
            <label className="label" htmlFor="description">Détails</label>
            <textarea id="description" name="description" rows={5} defaultValue={event?.description} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="conditions">Conditions</label>
            <textarea id="conditions" name="conditions" rows={5} defaultValue={event?.conditions} className="input" placeholder="Âge minimum, remboursement, objets interdits…" />
          </div>
        </div>
      </Section>

      <Section title="Référencement (SEO)" description="Comment l'événement apparaît dans Google et quand on partage son lien.">
        <div className="card">
          <SeoFields
            defaultTitle={event?.seoTitle ?? ""}
            defaultDescription={event?.seoDescription ?? ""}
            siteUrl={SITE_URL}
            siteName={SITE_NAME}
          />
        </div>
      </Section>

      <Section title="Publication">
        <div className="card flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-[13px] font-medium">
            <input type="checkbox" name="published" defaultChecked={event?.published} className="h-4 w-4 accent-[#DC3330]" />
            Publié : visible sur le site et dans Google
          </label>
          <button className="btn btn-primary">{event ? "Enregistrer l'événement" : "Créer l'événement"}</button>
        </div>
      </Section>
    </form>
  );
}
