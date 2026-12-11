import Link from "next/link";
import { SITE_NAME } from "@/lib/env";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-gray-200 py-6 text-center text-[12px] text-gray-500">
      <p>
        © {new Date().getFullYear()} {SITE_NAME} ·{" "}
        <Link href="/vendre" className="underline underline-offset-2 hover:text-brand">
          Vendre mes tickets
        </Link>{" "}
        ·{" "}
        <Link href="/confidentialite" className="underline underline-offset-2 hover:text-brand">
          Politique de confidentialité
        </Link>
      </p>
    </footer>
  );
}
