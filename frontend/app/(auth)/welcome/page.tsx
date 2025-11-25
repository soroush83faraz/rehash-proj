import Link from "next/link";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";

const WelcomePage = () => {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <section className="w-full max-w-md flex flex-col justify-between px-8 py-16 gap-16">
        <div className="text-center">
          <RehashTitle className="text-3xl font-bold mb-2">
            جای لوگو
          </RehashTitle>
          <RehashText className="text-sm text-gray-500 py-4">
            با آدم های فعال آشنا شو و فعالیت های جدید پیدا کن
          </RehashText>
        </div>

        <div className="w-full flex flex-col gap-4 items-center justify-center">
          <Link href="/login" className="w-full block ">
            <RehashButton
              text="ورود"
              customColor="white"
              isBordered={true}
              customSize="large"
            />
          </Link>

          <Link href="/signup" className="w-full block">
            <RehashButton
              text="ثبت‌نام"
              customColor="green"
              customSize="large"
            />
          </Link>
        </div>
      </section>
    </main>
  );
};

export default WelcomePage;
