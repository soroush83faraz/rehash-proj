const {
  getUserProfile,
  updateUserProfile
} = require('./profile.service.js');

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
    const { firstName, lastName, nickname , gender, birthdate } = req.body;

    const updated = await updateUserProfile(req.user.id, {
      firstName,
      lastName,
      nickname,
      gender,
      birthdate
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
};
