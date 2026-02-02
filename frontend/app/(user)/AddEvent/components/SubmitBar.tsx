"use client";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { text } from "stream/consumers";

type Props = {
  isLoading: boolean;
  texte:string;
  onSubmit: () => void;
};

export default function SubmitBar({ isLoading, onSubmit , texte }: Props) {
  return (
    <div className="fixed bottom-0 left-0 right-0 flex justify-center z-20">
      <div
        className="w-full max-w-md px-4 pt-3 pb-5"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 30%)",
        }}
      >
        <RehashButton
          text={isLoading ? "در حال ایجاد..." : texte}
          onPress={onSubmit}
          isLoading={isLoading}
          customColor="green"
          customSize="medium"
          className="rounded-2xl font-semibold text-[1.05rem]"
        />
      </div>
    </div>
  );
}
