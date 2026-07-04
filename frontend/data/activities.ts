// data/activities.ts
// Mirrors the backend Activity seed / DB (source of truth). Icons live in
// /public/activity-icons/<id>.svg and render via ActivityIcon.
import { ActivityType } from "@/types/activity";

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
    { running: ["دویدن", IMG] },
    { hiking: ["کوهنوردی", IMG] },
    { cycling: ["دوچرخه‌سواری", IMG] },
    { swimming: ["شنا", IMG] },
    { crossfit: ["کراس‌فیت", IMG] },
    { gymnastics: ["ژیمناستیک", IMG] },
  ],

  [ActivityType.FUN]: [
    { cafe_hangout: ["کافه گردی", IMG] },
    { camping: ["کمپینگ", IMG] },
    { cinema: ["سینما", IMG] },
    { gathering: ["دورهمی", IMG] },
    { mafia: ["مافیا", IMG] },
    { picnic: ["پیک نیک", IMG] },
    { stroll: ["پیاده‌روی", IMG] },
  ],

  [ActivityType.INTELLECTUAL]: [
    { board_game: ["بازی رومیزی", IMG] },
    { chess: ["شطرنج", IMG] },
    { discussion: ["مکالمه", IMG] },
    { group_study: ["مطالعه گروهی", IMG] },
    { reading: ["کتابخوانی", IMG] },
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
  | "cafe_hangout"
  | "camping"
  | "cinema"
  | "gathering"
  | "mafia"
  | "picnic"
  | "stroll"
  | "board_game"
  | "chess"
  | "discussion"
  | "group_study"
  | "reading"
  | string;
