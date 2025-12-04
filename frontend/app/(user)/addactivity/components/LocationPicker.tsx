"use client";

type Props = {
  lat: number | null;
  lng: number | null;
  error?: string;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
};

export default function LocationPicker({ lat, lng, error, onClick }: Props) {
  const hasLocation = lat !== null && lng !== null;

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        موقعیت روی نقشه <span className="text-red-500">*</span>
      </label>

      <div
        onClick={onClick}
        className="w-full h-48 rounded-2xl border-2 border-dashed border-gray-300 cursor-crosshair hover:border-[#17C964] transition-colors relative overflow-hidden"
        style={{
          backgroundImage:
            "url('https://tile.openstreetmap.org/12/2200/1477.png')",
          backgroundSize: "cover",
        }}
      >
        {!hasLocation && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">
            روی نقشه کلیک کن
          </div>
        )}
      </div>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
