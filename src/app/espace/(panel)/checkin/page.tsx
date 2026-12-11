import { PageHeader } from "@/components/admin/ui";
import { requireOrganizer } from "@/lib/organizer-auth";
import { CheckinClient } from "@/app/admin/(panel)/checkin/CheckinClient";
import { orgCheckInAction } from "../../actions";

export const metadata = { title: "Contrôle d'entrée" };

export default async function OrgCheckinPage() {
  await requireOrganizer();
  return (
    <div className="max-w-xl">
      <PageHeader title="Contrôle d'entrée" description="Scannez le QR code d'un ticket de vos événements (ou saisissez son code). Un ticket ne peut être validé qu'une seule fois." />
      <CheckinClient action={orgCheckInAction} />
    </div>
  );
}
