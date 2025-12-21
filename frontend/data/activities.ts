// data/activities.ts
import { ActivityType } from "@/types/activity";

// جایگزین آیکون‌ها
const IMG = null;

export const ACTIVITIES = {
  [ActivityType.SPORTS]: [
    { football: ["فوتبال", IMG] },
    { futsal: ["فوتسال", IMG] },
    { volleyball: ["والیبال", IMG] },
    { basketball: ["بسکتبال", IMG] },
    { badminton: ["بدمینتون", IMG] },
    { tennis: ["تنیس", IMG] },
    { pingpong: ["پینگ پنگ", IMG] },
    { running: ["دویدن / پیاده‌روی", IMG] },
    { hiking: ["کوهنوردی", IMG] },
    { cycling: ["دوچرخه‌سواری", IMG] },
    { swimming: ["شنا", IMG] },
    { crossfit: ["کراس‌فیت", IMG] },
    { gymnastics: ["ژیمناستیک", IMG] },
  ],

  [ActivityType.FUN]: [
    { coffee: ["کافی", IMG] },
    { cafe_hangout: ["کافه گردی", IMG] },
    { friendly_gathering: ["دورهمی دوستانه", IMG] },
    { park_walk: ["پیاده‌روی پارک", IMG] },
    { friendly_walk: ["پیاده‌روی دوستانه", IMG] },
    { cinema: ["سینما", IMG] },
    { restaurant: ["رستوران", IMG] },
    { mafia: ["بازی گروهی (مافیا)", IMG] },
    { picnic: ["پیک نیک", IMG] },
    { group_meal: ["ناهار/شام گروهی", IMG] },
  ],

  [ActivityType.INTELLECTUAL]: [
    { reading: ["کتابخوانی", IMG] },
    { group_study: ["مطالعه گروهی", IMG] },
    { chess: ["شطرنج", IMG] },
    { puzzles: ["پازل و بازی‌های فکری", IMG] },
    { study_planning: ["مطالعه و برنامه‌ریزی", IMG] },
    { discussion: ["مکالمه", IMG] },
  ],
};

export type ActivityId =
  | "football"
  | "futsal"
  | "volleyball"
  | "basketball"
  | "badminton"
  | "tennis"
  | "pingpong"
  | "running"
  | "hiking"
  | "cycling"
  | "swimming"
  | "crossfit"
  | "gymnastics"
  | "coffee"
  | "cafe_hangout"
  | "friendly_gathering"
  | "park_walk"
  | "friendly_walk"
  | "cinema"
  | "restaurant"
  | "mafia"
  | "picnic"
  | "group_meal"
  | "reading"
  | "group_study"
  | "chess"
  | "puzzles"
  | "study_planning"
  | "discussion"
  | string
