import { PageHeader } from "@/components/admin/ui";
import { checkInAction } from "@/app/admin/actions";
import { CheckinClient } from "./CheckinClient";

export const metadata = { title: "Contrôle d'entrée" };

export default function CheckinPage() {
  return (
    <div className="max-w-xl">
      <PageHeader
        title="Contrôle d'entrée"
        description="Scannez le QR code d'un ticket (ou saisissez son code). Un ticket ne peut être validé qu'une seule fois."
      />
      <CheckinClient action={checkInAction} />
    </div>
  );
}
