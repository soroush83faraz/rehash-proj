import Link from "next/link";
import RehashButton from "../components/ui/customizedUIs/RehashButton";

const page = () => {
  return (
    <main className="bg-black text-black flex items-center justify-center">
      <section className="w-full h-full bg-white rounded-none flex flex-col justify-between px-12 py-48 gap-20">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">جای لوگو</h1>
          <p className="text-sm text-gray-400 py-4">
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

export default page;
