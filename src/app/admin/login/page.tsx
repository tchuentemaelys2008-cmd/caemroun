import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Flash } from "@/components/Flash";
import { SITE_NAME } from "@/lib/env";
import { loginAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Connexion admin", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: { err?: string } }) {
  if (await getSession()) redirect("/admin");
  return (
    <div className="admin-root lining grid min-h-screen bg-[#F4F5F7] font-admin lg:grid-cols-[1fr_480px]">
      <aside className="relative hidden flex-col justify-between bg-[#15171C] p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-[16px] font-extrabold">{SITE_NAME.charAt(0)}</span>
          <span className="text-[17px] font-bold">{SITE_NAME}</span>
        </div>
        <div className="max-w-md">
          <p className="text-[28px] font-bold leading-tight tracking-tight">Vendez vos tickets, contrôlez l'entrée, suivez vos ventes.</p>
          <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
            Un seul espace pour vos événements, vos paiements Mobile Money et vos contrôles à l'entrée.
          </p>
        </div>
        <p className="text-[12px] text-slate-500">Espace réservé aux organisateurs.</p>
      </aside>

      <main className="grid place-items-center px-5 py-10">
        <form action={loginAction} className="w-full max-w-sm">
          <h1 className="text-[22px] font-bold tracking-tight text-slate-900">Connexion</h1>
          <p className="mb-6 mt-1 text-[13px] text-slate-500">Entrez vos identifiants pour accéder à l'espace admin.</p>
          <Flash err={searchParams.err} />
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" required autoComplete="username" className="input mb-4 py-2.5" />
          <label className="label" htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="input mb-6 py-2.5" />
          <button className="btn btn-primary w-full py-2.5">Se connecter</button>
        </form>
      </main>
    </div>
  );
}
