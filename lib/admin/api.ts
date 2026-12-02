import { ZodError } from "zod";
import { getSession, type Session, unauthorizedResponse } from "./auth/session";
import { ADMIN_ERROR_STATUS, AdminError, ERROR_MESSAGES } from "./errors";

type RouteContext<P> = { params: Promise<P> };
type Handler<P> = (request: Request, context: { params: P; session: Session }) => Promise<Response>;

/**
 * Wraps every /api/admin route handler: no session, no handler. Expected failures become
 * JSON `{ error, message }` with their status; anything else is logged and hidden behind a 500.
 */
export function adminRoute<P = Record<string, string>>(
  handler: Handler<P>,
  deps: { getSession: () => Promise<Session | null> } = { getSession },
) {
  return async (request: Request, context: RouteContext<P>): Promise<Response> => {
    const session = await deps.getSession();
    if (!session) return unauthorizedResponse();
    try {
      return await handler(request, { params: await context.params, session });
    } catch (error) {
      if (error instanceof AdminError) {
        return Response.json({ error: error.code, message: error.message }, { status: ADMIN_ERROR_STATUS[error.code] });
      }
      if (error instanceof ZodError) {
        return Response.json({ error: "invalid_input", message: ERROR_MESSAGES.invalid_input }, { status: 400 });
      }
      console.error("[admin api]", error);
      return Response.json({ error: "internal", message: "Une erreur est survenue. Réessayez." }, { status: 500 });
    }
  };
}
