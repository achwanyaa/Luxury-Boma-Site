import type { NextRequest } from "next/server";
import { runFollowUps } from "@/lib/server/pipeline";

export const maxDuration = 60;

// Run once a day by Vercel Cron, which sends CRON_SECRET as a bearer token.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  return Response.json(await runFollowUps());
}
