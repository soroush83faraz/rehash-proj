// app/(user)/profile/activity/page.tsx — "my interests" picker. Cheap endless
// rails (no WebGL) with tap-to-select, a twilight header, and clean glass chips
// summarising the picks. Selection reads via a white ring + solid check badge.
"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import EndlessActivityRail, {
  type RailActivity,
} from "@/components/profile/EndlessActivityRail";

type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL";

type BackendActivityItem = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type ActivitiesApiResponse = {
  message: string;
  data: Partial<Record<ActivityCategory, BackendActivityItem[]>>;
};

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  SPORTS: "ورزشی",
  FUN: "تفریحی",
  INTELLECTUAL: "فکری / آموزشی",
};

const CATEGORY_ORDER: ActivityCategory[] = ["SPORTS", "FUN", "INTELLECTUAL"];

async function safeText(res: Response) {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

/** GET /profile.favoriteActivities may arrive as an array or a grouped object. */
function extractFavoriteIds(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((a) => (a as { id?: string })?.id).filter(Boolean) as string[];
  }
  if (raw && typeof raw === "object") {
    const out: string[] = [];
    Object.values(raw as Record<string, unknown>).forEach((v) => {
      if (Array.isArray(v)) {
        v.forEach((a) => {
          const id = (a as { id?: string })?.id;
          if (id) out.push(id);
        });
      }
    });
    return out;
  }
  return [];
}

export default function ActivitiesPage() {
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  const [activitiesByCategory, setActivitiesByCategory] = useState<
    Partial<Record<ActivityCategory, BackendActivityItem[]>>
  >({});
  const [isLoadingActivities, setIsLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setIsLoadingActivities(true);
        setActivitiesError(null);

        const [catRes, profRes] = await Promise.all([
          apiFetch("/activities", { method: "GET" }),
          apiFetch("/profile", { method: "GET" }).catch(() => null),
        ]);

        const catText = await safeText(catRes);
        if (!catRes.ok) {
          if (!cancelled) setActivitiesError("خطا در دریافت لیست فعالیت‌ها");
          return;
        }
        const catJson: ActivitiesApiResponse = JSON.parse(catText);
        if (!cancelled) setActivitiesByCategory(catJson.data ?? {});

        if (profRes && profRes.ok) {
          try {
            const prof = JSON.parse(await safeText(profRes));
            const ids = extractFavoriteIds(prof?.favoriteActivities);
            if (!cancelled && ids.length) setSelectedActivities(new Set(ids));
          } catch {
            /* prefill is best-effort */
          }
        }
      } catch {
        if (!cancelled) setActivitiesError("خطا در ارتباط با سرور");
      } finally {
        if (!cancelled) setIsLoadingActivities(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(
    () => CATEGORY_ORDER.filter((c) => (activitiesByCategory[c]?.length ?? 0) > 0),
    [activitiesByCategory]
  );

  const byId = useMemo(() => {
    const m = new Map<string, RailActivity>();
    CATEGORY_ORDER.forEach((c) =>
      (activitiesByCategory[c] ?? []).forEach((a) =>
        m.set(a.id, { id: a.id, name: a.name, showcaseImageUrl: a.showcaseImageUrl })
      )
    );
    return m;
  }, [activitiesByCategory]);

  const selectedList = useMemo(
    () =>
      Array.from(selectedActivities)
        .map((id) => byId.get(id))
        .filter(Boolean) as RailActivity[],
    [selectedActivities, byId]
  );

  const toggleActivity = (activityId: string) => {
    setSelectedActivities((prev) => {
      const next = new Set(prev);
      if (next.has(activityId)) next.delete(activityId);
      else next.add(activityId);
      return next;
    });
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const activityIds = Array.from(selectedActivities);
      const res = await apiFetch("/profile", {
        method: "PATCH",
        body: JSON.stringify({ activityIds }),
      });
      const text = await safeText(res);
      if (!res.ok) {
        try {
          const parsed = JSON.parse(text);
          throw new Error(parsed?.message || parsed?.error || "خطا در ذخیره فعالیت‌ها");
        } catch {
          throw new Error("خطا در ذخیره فعالیت‌ها. لطفاً دوباره تلاش کن");
        }
      }
      showRehashToast({ message: "فعالیت‌ها ذخیره شد", type: "success" });
      setTimeout(() => {
        window.location.href = "/profile";
      }, 700);
    } catch (error: unknown) {
      showRehashToast({
        message: error instanceof Error ? error.message : "خطا در ارسال",
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-canvas" dir="rtl">
      {/* faint dot-grid so the canvas has quiet structure instead of dead white.
          Theme-adaptive (dots follow the content color at low alpha). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, color-mix(in srgb, var(--content) 8%, transparent) 1px, transparent 1.5px)",
          backgroundSize: "20px 20px",
          maskImage: "linear-gradient(to bottom, transparent 0, black 180px)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0, black 180px)",
        }}
      />

      {/* ---- twilight header: colour + depth so the top doesn't read as dead ---- */}
      <header
        className="relative z-10 overflow-hidden rounded-b-[var(--radius-xl)] shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <RehashAppBar variant="glass" backHref="/profile" title="علاقه‌مندی‌ها" />

        <div className="px-6 pb-6 pt-0.5">
          <p className="text-body text-white/75">
            از هر دسته چند مورد انتخاب کن؛ کافیه روی کارت بزنی.
          </p>
        </div>
      </header>

      {/* ---- endless rails, one per category ---- */}
      <main
        style={{ paddingBottom: "calc(var(--nav-h) + 168px)" }}
        className="relative z-10 pt-6"
      >
        {isLoadingActivities && (
          <p className="px-6 text-sm text-content-muted">در حال دریافت فعالیت‌ها…</p>
        )}
        {activitiesError && <p className="px-6 text-sm text-danger">{activitiesError}</p>}
        {!isLoadingActivities && !activitiesError && categories.length === 0 && (
          <p className="px-6 text-sm text-content-muted">فعلاً فعالیتی برای نمایش وجود ندارد.</p>
        )}

        {categories.map((cat, i) => {
          const items = (activitiesByCategory[cat] ?? []).map((a) => ({
            id: a.id,
            name: a.name,
            showcaseImageUrl: a.showcaseImageUrl,
          }));
          const countInCat = items.filter((it) => selectedActivities.has(it.id)).length;

          return (
            <section key={cat} className="mb-6">
              <div className="mb-1.5 flex items-center gap-2 px-6">
                <h2 className="m-0 text-subhead font-bold text-content">{CATEGORY_LABEL[cat]}</h2>
                {countInCat > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-content/8 px-1.5 text-micro font-bold text-content ring-1 ring-line">
                    {countInCat}
                  </span>
                )}
              </div>
              <EndlessActivityRail
                items={items}
                selected={selectedActivities}
                onToggle={toggleActivity}
                reverse={i % 2 === 1}
              />
            </section>
          );
        })}
      </main>

      {/* ---- confirm bar: your picks + تایید, sitting ABOVE the tab bar ---- */}
      {selectedActivities.size > 0 && (
        <div
          className="fixed inset-x-0 z-30 flex justify-center md:pr-60"
          style={{ bottom: "var(--nav-h)" }}
        >
          <div className="w-full max-w-[430px] border-t border-line bg-surface/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
            {/* your picks — neutral chips, tap to remove */}
            <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-0.5">
              {selectedList.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleActivity(a.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-content/[0.06] py-1.5 pe-2.5 ps-3 text-label font-medium text-content ring-1 ring-line transition-transform active:scale-95"
                >
                  <ActivityIcon type={a.id as never} className="h-4 w-4 text-accent" />
                  {a.name}
                  <X className="h-3.5 w-3.5 text-content-muted" strokeWidth={2.5} />
                </button>
              ))}
            </div>
            <RehashButton
              onPress={handleSubmit}
              isLoading={isLoading}
              isDisabled={false}
              text={isLoading ? "در حال ذخیره..." : `تایید (${selectedActivities.size})`}
              customColor="green"
              customSize="medium"
              isFullWidth
              className="rounded-2xl text-[1.125rem] font-semibold"
            />
          </div>
        </div>
      )}
    </div>
  );
}
