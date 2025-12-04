"use client";

type Props = {
  value: string;
  error?: string;
  onOpen: () => void;
};

export default function DateTimeField({ value, error, onOpen }: Props) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        تاریخ و ساعت شروع <span className="text-red-500">*</span>
      </label>

      <button
        onClick={onOpen}
        type="button"
        className="w-full text-right px-4 py-3 rounded-2xl border border-gray-200 bg-white hover:border-gray-300 text-sm"
      >
        {value ? value : <span className="text-gray-400">انتخاب تاریخ و ساعت</span>}
      </button>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
