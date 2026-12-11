import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { SITE_NAME } from "@/lib/env";
import { requireOrganizer } from "@/lib/organizer-auth";
import { logoutOrganizerAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const o = await requireOrganizer();
  return (
    <div className="admin-root lining min-h-screen bg-[#F4F5F7] font-admin text-slate-900">
      <AdminSidebar variant="organizer" email={o.email} siteName={SITE_NAME} counts={{}} logout={logoutOrganizerAction} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
