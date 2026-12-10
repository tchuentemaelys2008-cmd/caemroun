import { randomBytes, randomInt } from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans 0/O/1/I

export function randomCode(len: number) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/** Jeton long et imprévisible utilisé dans les URL de commande */
export const newToken = () => randomBytes(18).toString("base64url");
/** Référence courte lisible : TKA-7F3K9Q */
export const newOrderRef = () => `TKA-${randomCode(6)}`;
/** Code unique d'un ticket (contenu du QR code) : TKT-XXXXXXXXXX */
export const newTicketCode = () => `TKT-${randomCode(10)}`;
