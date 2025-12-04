type ActivityCategory = "sports" | "fun" | "intellectual";

type NewActivityState = {
  category: ActivityCategory | "";
  subcategory: string;
  name: string;
  description: string;
  startTime: string;
  capacity: string;
  lat: number | null;
  lng: number | null;
};

type FormErrors = Partial<Record<keyof NewActivityState | "location", string>>;

const SPORTS_ACTIVITIES = [
  "فوتبال",
  "بسکتبال",
  "والیبال",
  "دوچرخه‌سواری",
  "دویدن",
  "یوگا",
  "شنا",
  "بدنسازی",
  "کوهنوردی",
  "پیلاتس",
];

const FUN_ACTIVITIES = [
  "کافه",
  "پیاده‌روی",
  "سینما",
  "موزه",
  "رستوران",
  "کنسرت",
  "اتاق فرار",
  "بردگیم",
  "بازی رومیزی",
  "پیک‌نیک",
];

const INTELLECTUAL_ACTIVITIES = [
  "کتاب‌خوانی",
  "شطرنج",
  "بحث علمی",
  "زبان",
  "نقاشی",
  "موسیقی",
  "برنامه‌نویسی",
  "گفت‌وگوی فلسفی",
  "کارگاه آموزشی",
  "باشگاه مطالعه",
];

const SUBCATEGORY_OPTIONS: Record<ActivityCategory, string[]> = {
  sports: SPORTS_ACTIVITIES,
  fun: FUN_ACTIVITIES,
  intellectual: INTELLECTUAL_ACTIVITIES,
};

// ---- جلالی ساده مثل ویدیوت ----
const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
