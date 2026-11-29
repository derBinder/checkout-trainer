import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ROUTES } from "@/i18n/paths";
import { localeRedirectPath } from "@/i18n/server";
import { auth } from "./index";
import { isActiveOperator } from "./operator";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  status: "pending" | "active" | "blocked";
  role: string;
  newPerDay: number;
};

/**
 * Der Status kommt pro Anfrage frisch aus der Datenbank (kein Cookie-Cache).
 * cache(): Layout und Seite derselben Anfrage teilen sich eine Abfrage.
 * disableRefresh: Server Components dürfen kein Cookie setzen. Eine Verlängerung
 * hier ginge nur in die Datenbank, das Cookie liefe trotzdem ab. Verlängert wird
 * über SessionRefresh im Client.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  });
  if (!session) return null;
  const u = session.user as typeof session.user & {
    status: SessionUser["status"];
    role?: string | null;
    newPerDay: number;
  };
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    status: u.status,
    role: u.role ?? "user",
    newPerDay: u.newPerDay,
  };
});

/** Die eine Regel für ein freigeschaltetes Konto, geteilt von getActiveUser und requireActiveUser. */
function isActive(u: SessionUser | null): u is SessionUser & { status: "active" } {
  return u?.status === "active";
}

/** Das aktive Konto der Sitzung oder null, ohne Umleitung: für Server Actions. */
export async function getActiveUser(): Promise<SessionUser | null> {
  const u = await getSessionUser();
  return isActive(u) ? u : null;
}

export async function requireActiveUser(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (isActive(u)) return u;
  // Ohne aktives Konto entscheidet die Sitzung das Ziel: keine zur Anmeldung, sonst nach /pending.
  redirect(await localeRedirectPath(u ? ROUTES.pending : ROUTES.signIn));
}

/**
 * Nur das aktive Betreiberkonto. Ein aktiver Nicht-Betreiber landet auf /today:
 * Mit Cache Components steht der Status 200 schon fest, bevor diese Prüfung
 * läuft, eine echte 404 gibt es nicht mehr (Entscheidung des Auftraggebers).
 */
export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireActiveUser();
  if (!isActiveOperator(u)) redirect(await localeRedirectPath(ROUTES.today));
  return u;
}
