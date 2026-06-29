// app/api/geocode/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs"; // برای اطمینان از رفتار پایدار cache/ratelimit in-memory
export const dynamic = "force-dynamic"; // چون به IP و نرخ وابسته است، کش Next را خاموش می‌کنیم

type GeocodeItem = {
  place_id: number | string;
  licence?: string;
  osm_type?: string;
  osm_id?: number | string;
  lat: string;
  lon: string;
  display_name: string;
  class?: string;
  type?: string;
  importance?: number;
  address?: Record<string, unknown>;
};

type GeocodeResult = {
  id: string;
  name: string; // display label
  lat: number;
  lng: number;
  bbox?: [number, number, number, number]; // [west, south, east, north]
  raw?: GeocodeItem;
};

// ------------------------
// In-memory TTL Cache
// ------------------------
type CacheEntry<T> = { value: T; expiresAt: number };
const cache = new Map<string, CacheEntry<GeocodeResult[]>>();

function cacheGet(key: string): GeocodeResult[] | null {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() > e.expiresAt) {
    cache.delete(key);
    return null;
  }
  return e.value;
}

function cacheSet(key: string, value: GeocodeResult[], ttlMs: number) {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// ------------------------
// Simple IP Rate Limit (token bucket-ish)
// ------------------------
type RateState = { tokens: number; lastRefill: number };
const rate = new Map<string, RateState>();

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();

  const xrip = req.headers.get("x-real-ip");
  if (xrip) return xrip;

  return "unknown";
}


function rateLimit(ip: string, opts: { capacity: number; refillPerSec: number }) {
  const now = Date.now();
  const st = rate.get(ip) ?? { tokens: opts.capacity, lastRefill: now };

  // refill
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

// ------------------------
// Helpers
// ------------------------
function toNumberSafe(x: unknown): number | null {
  const n = typeof x === "string" ? Number(x) : typeof x === "number" ? x : NaN;
  return Number.isFinite(n) ? n : null;
}

function normalize(items: GeocodeItem[]): GeocodeResult[] {
  return items
    .map((it) => {
      const lat = toNumberSafe(it.lat);
      const lng = toNumberSafe(it.lon);
      if (lat === null || lng === null) return null;

      // Nominatim sometimes provides boundingbox: [south, north, west, east]
      const bb = (it as any).boundingbox as string[] | undefined;
      let bbox: GeocodeResult["bbox"] | undefined;
      if (Array.isArray(bb) && bb.length === 4) {
        const south = Number(bb[0]);
        const north = Number(bb[1]);
        const west = Number(bb[2]);
        const east = Number(bb[3]);
        if ([south, north, west, east].every((v) => Number.isFinite(v))) {
          bbox = [west, south, east, north];
        }
      }

      return {
        id: String(it.place_id),
        name: it.display_name,
        lat,
        lng,
        bbox,
        raw: it,
      } satisfies GeocodeResult;
    })
    .filter(Boolean) as GeocodeResult[];
}

function buildNominatimUrl(params: {
  q: string;
  limit: number;
  acceptLanguage?: string;
  countrycodes?: string; // e.g. "ir"
  viewbox?: string; // "west,south,east,north" for proximity bias
}): string {
  const base = process.env.NOMINATIM_BASE_URL?.trim() || "https://nominatim.openstreetmap.org";
  const url = new URL("/search", base);

  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", params.q);
  url.searchParams.set("limit", String(params.limit));
  url.searchParams.set("addressdetails", "1");
  // richer fields → disambiguate same-named places (district/category) + fa names
  url.searchParams.set("namedetails", "1");
  url.searchParams.set("extratags", "1");
  url.searchParams.set("dedupe", "1");

  if (params.countrycodes) url.searchParams.set("countrycodes", params.countrycodes);

  // proximity bias toward the current map viewport (soft — bounded=0)
  if (params.viewbox) {
    url.searchParams.set("viewbox", params.viewbox);
    url.searchParams.set("bounded", "0");
  }

  if (params.acceptLanguage) url.searchParams.set("accept-language", params.acceptLanguage);

  return url.toString();
}

// ------------------------
// Route
// ------------------------
export async function GET(req: NextRequest) {
  const ip = getClientIp(req);

  // ظرفیت 10 درخواست فوری، سپس حدود 1 درخواست در ثانیه
  const rl = rateLimit(ip, { capacity: 10, refillPerSec: 1 });
  if (!rl.ok) {
    return NextResponse.json(
      { message: "rate_limited", error: "Too many requests. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const limitRaw = searchParams.get("limit") || "8";
  const countrycodes = (searchParams.get("countrycodes") || "").trim(); // اختیاری، مثل "ir"
  const viewbox = (searchParams.get("viewbox") || "").trim(); // "w,s,e,n" proximity bias

  if (q.length < 2) {
    return NextResponse.json(
      { message: "invalid_query", error: "Query is too short." },
      { status: 400 }
    );
  }

  // limit را کنترل کنید تا abuse نشود
  const limit = Math.max(1, Math.min(10, Number(limitRaw) || 8));

  // Cache Key
  const cacheKey = `q:${q.toLowerCase()}|limit:${limit}|cc:${countrycodes || "-"}|vb:${viewbox || "-"}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    return NextResponse.json(
      { message: "ok", source: "cache", data: cached },
      { status: 200 }
    );
  }

  const appName = process.env.APP_NAME?.trim() || "Rehash";
  const publicUrl = process.env.APP_PUBLIC_URL?.trim() || "";
  const contactEmail = process.env.APP_CONTACT_EMAIL?.trim() || "";

  const userAgentParts = [
    `${appName}/1.0`,
    publicUrl ? `(${publicUrl})` : "",
    contactEmail ? `contact:${contactEmail}` : "",
  ].filter(Boolean);

  // زبان ترجیحی
  const acceptLanguage = req.headers.get("accept-language") || "fa-IR,fa;q=0.9,en;q=0.6";

  const url = buildNominatimUrl({
    q,
    limit,
    acceptLanguage: "fa",
    countrycodes: countrycodes || undefined,
    viewbox: viewbox || undefined,
  });

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": userAgentParts.join(" "),
        "Accept": "application/json",
        "Accept-Language": acceptLanguage,
        ...(publicUrl ? { "Referer": publicUrl } : {}),
      },
      // نکته: fetch در Node cache ندارد. ما cache را خودمان انجام دادیم.
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json(
        {
          message: "upstream_error",
          error: "Nominatim request failed.",
          status: res.status,
          detail: text.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const json = (await res.json()) as GeocodeItem[];
    const data = normalize(Array.isArray(json) ? json : []);

    // TTL: 5 دقیقه (برای سرچ‌ها معمولاً کافی است)
    cacheSet(cacheKey, data, 5 * 60 * 1000);

    return NextResponse.json(
      { message: "ok", source: "upstream", data },
      { status: 200 }
    );
  } catch (e: any) {
    return NextResponse.json(
      { message: "server_error", error: e?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
