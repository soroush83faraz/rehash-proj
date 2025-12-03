// data/activities.ts
export interface Activity {
  id: string;
  name: string;
  imageUrl: string;
  category: string;
}

//mock data (they must come from back)
export const ACTIVITIES: Activity[] = [
  // فعالیت‌های ورزشی
  {
    id: "football",
    name: "فوتبال",
    imageUrl:
      "https://images.unsplash.com/photo-1603508434829-7c4282d74483?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzb2NjZXIlMjBmb290YmFsbCUyMGZpZWxkfGVufDF8fHx8MTc2MzY2MDYyNnww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },
  {
    id: "basketball",
    name: "بسکتبال",
    imageUrl:
      "https://images.unsplash.com/photo-1633672267906-57dc7b0da6f4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiYXNrZXRiYWxsJTIwY291cnQlMjBnYW1lfGVufDF8fHx8MTc2MzY1NzYxM3ww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },
  {
    id: "running",
    name: "دویدن",
    imageUrl:
      "https://images.unsplash.com/photo-1717544507257-e80b65334c6c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxydW5uaW5nJTIwam9nZ2luZyUyMGV4ZXJjaXNlfGVufDF8fHx8MTc2MzcwMzU2N3ww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },
  {
    id: "yoga",
    name: "یوگا",
    imageUrl:
      "https://images.unsplash.com/photo-1590767443384-2e06da4f831c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b2dhJTIwbWVkaXRhdGlvbiUyMHByYWN0aWNlfGVufDF8fHx8MTc2MzY0OTk3NHww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },
  {
    id: "walking",
    name: "پیاده‌روی",
    imageUrl:
      "https://images.unsplash.com/photo-1563141429-efb9a4493372?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoaWtpbmclMjB3YWxraW5nJTIwdHJhaWx8ZW58MXx8fHwxNzYzNzAzNTY4fDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },
  {
    id: "mountain",
    name: "کوهنوردی",
    imageUrl:
      "https://images.unsplash.com/photo-1707010682795-30bbd41723a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb3VudGFpbiUyMGNsaW1iaW5nJTIwaGlraW5nfGVufDF8fHx8MTc2MzcwMzU2OHww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های ورزشی",
  },

  // فعالیت‌های خوش‌گذرونی
  {
    id: "cafe",
    name: "کافه رفتن",
    imageUrl:
      "https://images.unsplash.com/photo-1604552914267-90a8d81a4254?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWZlJTIwY29mZmVlJTIwc2hvcHxlbnwxfHx8fDE3NjM2NDUxNDd8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },
  {
    id: "cinema",
    name: "سینما",
    imageUrl:
      "https://images.unsplash.com/photo-1739433437912-cca661ba902f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaW5lbWElMjBtb3ZpZSUyMHRoZWF0ZXJ8ZW58MXx8fHwxNzYzNjQ1OTY5fDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },
  {
    id: "picnic",
    name: "پیک‌نیک",
    imageUrl:
      "https://images.unsplash.com/photo-1751718915753-15553b960a0d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaWNuaWMlMjBvdXRkb29yJTIwZm9vZHxlbnwxfHx8fDE3NjM3MDM1Njl8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },
  {
    id: "citywalk",
    name: "گردش شهری",
    imageUrl:
      "https://images.unsplash.com/photo-1690848862526-5c1fdc2b04c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaXR5JTIwd2FsayUyMHVyYmFufGVufDF8fHx8MTc2MzcwMzU3MHww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },
  {
    id: "concert",
    name: "کنسرت",
    imageUrl:
      "https://images.unsplash.com/photo-1631061434620-db65394197e2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb25jZXJ0JTIwbXVzaWMlMjBsaXZlfGVufDF8fHx8MTc2MzcwMzU3MHww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },
  {
    id: "games",
    name: "بازی گروهی",
    imageUrl:
      "https://images.unsplash.com/photo-1677094365560-9f88ce594e7c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxib2FyZCUyMGdhbWVzJTIwZnJpZW5kc3xlbnwxfHx8fDE3NjM2ODA0OTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های خوش‌گذرونی",
  },

  // فعالیت‌های فکری
  {
    id: "reading",
    name: "کتاب‌خوانی",
    imageUrl:
      "https://images.unsplash.com/photo-1582203914614-e23623afc345?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyZWFkaW5nJTIwYm9va3MlMjBsaWJyYXJ5fGVufDF8fHx8MTc2MzU5NjAzNHww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
  {
    id: "discussion",
    name: "بحث و گفت‌وگو",
    imageUrl:
      "https://images.unsplash.com/photo-1726250873230-5bccf790a886?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkaXNjdXNzaW9uJTIwY29udmVyc2F0aW9uJTIwcGVvcGxlfGVufDF8fHx8MTc2MzcwMzU3MXww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
  {
    id: "boardgame",
    name: "بازی فکری",
    imageUrl:
      "https://images.unsplash.com/photo-1677816156435-e844da620fa9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxib2FyZCUyMGdhbWUlMjBzdHJhdGVneXxlbnwxfHx8fDE3NjM3MDM1NzF8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
  {
    id: "class",
    name: "کلاس آموزشی",
    imageUrl:
      "https://images.unsplash.com/photo-1759922378123-a1f4f1e39bae?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjbGFzc3Jvb20lMjBsZWFybmluZyUyMGVkdWNhdGlvbnxlbnwxfHx8fDE3NjM2MDIyODN8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
  {
    id: "language",
    name: "زبان‌آموزی",
    imageUrl:
      "https://images.unsplash.com/photo-1534644107580-3a4dbd494a95?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsYW5ndWFnZSUyMGxlYXJuaW5nJTIwc3R1ZHl8ZW58MXx8fHwxNjM2NTQ0MzV8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
  {
    id: "workshop",
    name: "کارگاه‌ها",
    imageUrl:
      "https://images.unsplash.com/photo-1612353270092-950fa1420187?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3b3Jrc2hvcCUyMGNyZWF0aXZlJTIwY3JhZnR8ZW58MXx8fHwxNzYzNzAzNTcyfDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "فعالیت‌های فکری",
  },
];


export const CATEGORIES = [
  "فعالیت‌های ورزشی",
  "فعالیت‌های خوش‌گذرونی",
  "فعالیت‌های فکری",
];
