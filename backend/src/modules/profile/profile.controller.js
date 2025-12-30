const { message } = require('../../config/prisma.js');
const {
  getUserProfile,
  updateUserProfile,
  updateAvatar,
  getFavoriteActivities,
  setFavoriteActivities
} = require('./profile.service.js');

const { uploadAvatarToStorage } = require('../../utils/storage/avatar.storage.js');

module.exports.getUserProfile = async (req, res, next) => {
  try {
    const profile = await getUserProfile(req.user.id);

    if (!profile) {
      return res.status(404).json({
        code: "PROFILE_NOT_FOUND",
        message: "پروفایل یافت نشد"
      });
    }

    return res.json(profile);
  } catch (err) {
    next(err);
  }
};

module.exports.updateUserProfile = async (req, res, next) => {
  try {
    // The frontend may send only changed fields (PATCH semantics) or the full profile.
    // We persist only known keys and ignore unknown keys.
    const allowedKeys = new Set(["firstName", "lastName", "nickname", "gender", "birthdate"]);
    const payload = req.body && typeof req.body === "object" ? req.body : {};

    const data = {};
    for (const [key, value] of Object.entries(payload)) {
      if (allowedKeys.has(key)) data[key] = value;
    }

    // Also allow updating favorite activities from the same update call
    // by passing { activityIds: [..] }.
    let favorites = undefined;
    if (Object.prototype.hasOwnProperty.call(payload, "activityIds")) {
      const { activityIds } = payload;
      if (!Array.isArray(activityIds)) {
        return res.status(400).json({
          code: "INVALID_BODY",
          message: "activityIds باید یک آرایه باشد"
        });
      }

      favorites = await setFavoriteActivities(req.user.id, activityIds);
    }

    const updated = await updateUserProfile(req.user.id, data);

    // Backward-compatible: keep old response shape, but add favorites if updated.
    return res.json({
      ...updated,
      ...(favorites !== undefined ? { favoriteActivities: favorites } : {})
    });
  } catch (err) {
    next(err);
  }
};


module.exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        code: "AVATAR_REQUIRED",
        message: "فایل تصویر ارسال نشده است"
      });
    }

    const { publicUrl } = await uploadAvatarToStorage({
      userId: req.user.id,
      file: req.file
    });

    const updated = await updateAvatar(req.user.id, publicUrl);
    return res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

module.exports.setFavoriteActivities = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { activityIds } = req.body;

    if (!Array.isArray(activityIds)) {
      return res.status(400).json({
        code: "INVALID_BODY",
        message: "activityIds باید یک آرایه باشد"
      });
    }

    const activities = await setFavoriteActivities(userId, activityIds);

    return res.status(200).json({
      message: "لیست علاقه‌مندی‌ها با موفقیت به‌روزرسانی شد",
      data: activities
    });
  } catch (err) {
    next(err);
  }
};

module.exports.getFavoriteActivities = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const activities = await getFavoriteActivities(userId);

    res.status(200).json({
      message: "فعالیت های مورد علاقه کاربر با موفقیت دریافت شد",
      data: activities
    });
  } catch (err) {
    next(err);
  }
};
