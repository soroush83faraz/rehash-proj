import Link from "next/link";
import RehashButton from "../components/ui/customizedUIs/RehashButton";

const Page = () => {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center">
      <section className="w-full max-w-md bg-background flex flex-col justify-between px-8 py-16 gap-16">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">جای لوگو</h1>
          <p className="text-sm text-gray-500 py-4">
            با آدم های فعال آشنا شو و فعالیت های جدید پیدا کن
          </p>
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

export default Page;
