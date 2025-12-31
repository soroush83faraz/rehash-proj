// app/api/profile/route.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL;

function backendUrl(path: string) {
  if (!BACKEND_BASE_URL) throw new Error("BACKEND_BASE_URL is not set");
  return `${BACKEND_BASE_URL}${path}`;
}

export async function GET(req: NextRequest) {
  try {
    const res = await fetch(backendUrl("/profile"), {
      method: "GET",
      headers: {
        cookie: req.headers.get("cookie") ?? "",
        // اگر بک‌اند به header خاص نیاز دارد اینجا اضافه کن
      },
      cache: "no-store",
    });

    const bodyText = await res.text();
    return new NextResponse(bodyText, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "application/json",
        "x-proxy-status": String(res.status),
      },
    });
  } catch (e: any) {
    return NextResponse.json(
      { message: e?.message ?? "Proxy GET /profile failed" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();

    const res = await fetch(backendUrl("/profile"), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        cookie: req.headers.get("cookie") ?? "",
      },
      body: JSON.stringify(body),
    });

    const bodyText = await res.text();
    return new NextResponse(bodyText, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "application/json",
        "x-proxy-status": String(res.status),
      },
    });
  } catch (e: any) {
    return NextResponse.json(
      { message: e?.message ?? "Proxy PUT /profile failed" },
      { status: 500 }
    );
  }
}
