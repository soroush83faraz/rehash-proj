import Link from "next/link";
import { MapPin } from "lucide-react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import LivingPin from "@/components/ui/brand/LivingPin";
import AuthBuddies from "@/components/auth/AuthBuddies";

const WelcomePage = () => {
  return (
    <main
      className="relative flex min-h-dvh items-center justify-center px-6"
      style={{ background: "var(--grad-twilight)" }}
    >
      {/* soft gold bloom behind the brand */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "var(--accent)", opacity: 0.1, filter: "blur(80px)" }}
      />

      <section className="relative z-10 flex w-full max-w-md flex-col items-center gap-12 py-16 text-center">
        {/* Brand — the Living Pin signature */}
        <div className="flex flex-col items-center gap-7">
          <LivingPin size={104} fill={0.7} groundRing>
            <MapPin className="h-12 w-12" strokeWidth={2.4} />
          </LivingPin>

          <div className="space-y-3">
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-white">
              Rehash
            </h1>
            <p className="px-4 leading-relaxed text-white/70">
              با آدم‌های فعال آشنا شو و فعالیت‌های جدید نزدیکت رو پیدا کن
            </p>
          </div>
        </div>

        {/* The welcoming committee — they follow your cursor */}
        <AuthBuddies standing scale={0.9} />

        {/* Actions */}
        <div className="flex w-full flex-col gap-3">
          <Link href="/signup" className="block w-full">
            <RehashButton text="بزن بریم" customColor="green" customSize="large" />
          </Link>
          <Link href="/login" className="block w-full">
            <RehashButton
              text="قبلاً حساب دارم"
              customColor="white"
              customSize="large"
            />
          </Link>
        </div>
      </section>
    </main>
  );
};

export default WelcomePage;
