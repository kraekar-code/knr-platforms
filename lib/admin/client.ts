import { ERROR_MESSAGES, type AdminErrorCode } from "./errors";

export type AdminResult<T> = { ok: true; data: T } | { ok: false; code: string; message: string };

const NETWORK_MESSAGE = "Connexion impossible. Vérifiez votre réseau et réessayez.";
const GENERIC_MESSAGE = "Une erreur est survenue. Réessayez.";

/**
 * Calls a back-office API route from the browser. An expired session sends the user back to the
 * login page; every other failure comes back as a message ready to show.
 */
export async function adminFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<AdminResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    return { ok: false, code: "network", message: NETWORK_MESSAGE };
  }
  if (response.status === 401) {
    window.location.assign("/admin/login");
    return { ok: false, code: "unauthorized", message: ERROR_MESSAGES.unauthorized };
  }
  const body = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data: body as T };
  const code = typeof body?.error === "string" ? body.error : "internal";
  const fromServer = typeof body?.message === "string" ? body.message : null;
  // The server's wording wins when it says more than the table does (which variable is missing).
  const message = (code === "analysis_not_configured" ? fromServer : null) ?? ERROR_MESSAGES[code as AdminErrorCode] ?? fromServer ?? GENERIC_MESSAGE;
  return { ok: false, code, message };
}
