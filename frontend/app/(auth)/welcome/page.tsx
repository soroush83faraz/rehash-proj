import Link from "next/link";
import { MapPin } from "lucide-react";
import RehashButton from "@/components/ui/buttons/RehashButton";

const WelcomePage = () => {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-canvas px-6">
      <section className="w-full max-w-md flex flex-col items-center text-center gap-12 py-16">
        {/* Brand */}
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-[26px] bg-navy-900 flex items-center justify-center shadow-[0_14px_44px_rgba(8,17,40,0.28)]">
              <MapPin className="w-10 h-10 text-gold-500" strokeWidth={2.4} />
            </div>
            <span className="absolute -bottom-1.5 -left-1.5 w-7 h-7 rounded-full bg-accent border-4 border-canvas" />
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold tracking-tight text-content">
              Rehash
            </h1>
            <p className="text-content-muted leading-relaxed px-4">
              با آدم‌های فعال آشنا شو و فعالیت‌های جدید نزدیکت رو پیدا کن
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-3">
          <Link href="/signup" className="w-full block">
            <RehashButton text="بزن بریم" customColor="green" customSize="large" />
          </Link>
          <Link href="/login" className="w-full block">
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
