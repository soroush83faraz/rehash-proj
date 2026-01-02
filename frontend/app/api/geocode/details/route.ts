import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type NominatimDetailsResponse = Record<string, any>;

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();

  const xrip = req.headers.get("x-real-ip");
  if (xrip) return xrip;

  return "unknown";
}


// rate limit خیلی ساده (مشابه route قبلی)
type RateState = { tokens: number; lastRefill: number };
const rate = new Map<string, RateState>();

function rateLimit(ip: string, opts: { capacity: number; refillPerSec: number }) {
  const now = Date.now();
  const st = rate.get(ip) ?? { tokens: opts.capacity, lastRefill: now };

  const elapsedSec = (now - st.lastRefill) / 1000;
  const refill = elapsedSec * opts.refillPerSec;
  st.tokens = Math.min(opts.capacity, st.tokens + refill);
  st.lastRefill = now;

  if (st.tokens < 1) {
    rate.set(ip, st);
    return { ok: false, retryAfterSec: 2 };
  }
  st.tokens -= 1;
  rate.set(ip, st);
  return { ok: true, retryAfterSec: 0 };
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(ip, { capacity: 15, refillPerSec: 2 });
  if (!rl.ok) {
    return NextResponse.json(
      { message: "rate_limited", error: "Too many requests. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(req.url);
  const placeId = (searchParams.get("place_id") || "").trim();

  if (!placeId) {
    return NextResponse.json(
      { message: "invalid_query", error: "place_id is required." },
      { status: 400 }
    );
  }

  const base = process.env.NOMINATIM_BASE_URL?.trim() || "https://nominatim.openstreetmap.org";

  // /details?place_id=...&format=json
  const url = new URL("/details", base);
  url.searchParams.set("place_id", placeId);
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("linkedplaces", "1");
  url.searchParams.set("hierarchy", "1");
  url.searchParams.set("keywords", "1");

  const appName = process.env.APP_NAME?.trim() || "Rehash";
  const publicUrl = process.env.APP_PUBLIC_URL?.trim() || "";
  const contactEmail = process.env.APP_CONTACT_EMAIL?.trim() || "";
  const userAgentParts = [
    `${appName}/1.0`,
    publicUrl ? `(${publicUrl})` : "",
    contactEmail ? `contact:${contactEmail}` : "",
  ].filter(Boolean);

  const acceptLanguage = req.headers.get("accept-language") || "fa-IR,fa;q=0.9,en;q=0.6";

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "User-Agent": userAgentParts.join(" "),
        "Accept": "application/json",
        "Accept-Language": acceptLanguage,
        ...(publicUrl ? { "Referer": publicUrl } : {}),
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json(
        {
          message: "upstream_error",
          error: "Nominatim details request failed.",
          status: res.status,
          detail: text.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const json = (await res.json()) as NominatimDetailsResponse;
    return NextResponse.json({ message: "ok", data: json }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json(
      { message: "server_error", error: e?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
