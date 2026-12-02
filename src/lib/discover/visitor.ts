import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  isVisitorId,
  visitorCookie,
  visitorCookieOptions,
} from "./visitor-cookie";

const participantCookie = "akiba_participant";

export const participantCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9-]{2,20}$/)
  .transform((value) => value.toUpperCase());

export async function visitorId() {
  const jar = await cookies();
  const current = jar.get(visitorCookie)?.value;

  if (isVisitorId(current)) return current;

  const id = crypto.randomUUID();
  jar.set(visitorCookie, id, visitorCookieOptions);
  return id;
}

export async function currentVisitorId() {
  const current = (await cookies()).get(visitorCookie)?.value;
  return isVisitorId(current) ? current : null;
}

export async function participantCode() {
  const value = (await cookies()).get(participantCookie)?.value;
  const parsed = participantCodeSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function rememberParticipant(code: string) {
  (await cookies()).set(participantCookie, code, visitorCookieOptions);
}
