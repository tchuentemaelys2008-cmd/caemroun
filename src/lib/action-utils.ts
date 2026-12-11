import { redirect } from "next/navigation";

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
export const checked = (fd: FormData, key: string) => fd.get(key) === "on";
export const ids = (fd: FormData, key: string) => fd.getAll(key).map(String).filter(Boolean);

/** Redirige avec un message (ok / err) affiché par <Flash /> */
export function go(path: string, kind: "ok" | "err", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);
}
