import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { SITE_NAME } from "@/lib/env";
import { logoutAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
// L'espace admin ne doit jamais apparaître dans Google
export const metadata = { robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [toRefund, pendingOrganizers, eventsToReview] = await Promise.all([
    db.order.count({ where: { status: "REFUND_REQUIRED" } }).catch(() => 0),
    db.organizer.count({ where: { status: "PENDING" } }).catch(() => 0),
    db.event.count({ where: { organizerId: { not: null }, published: false, submittedAt: { not: null } } }).catch(() => 0),
  ]);

  return (
    <div className="admin-root lining min-h-screen bg-[#F4F5F7] font-admin text-slate-900">
      <AdminSidebar email={session.email} siteName={SITE_NAME} counts={{ orders: toRefund, organizers: pendingOrganizers + eventsToReview }} logout={logoutAction} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
