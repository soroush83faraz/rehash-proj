const {
  getUserProfile,
  updateUserProfile
} = require('./profile.service.js')

module.exports.getUserProfile = async (req, res, next) => {
  try {
    const profile = await getUserProfile(req.user.id);
    if (!profile) return res.status(404).json({ message: "Profile not found!" });

    return res.json(profile);
  } catch (err) {
    next(err);
  }
};

module.exports.updateUserProfile = async (req, res, next) => {
  let { firstName, lastName, gender, birthdate } = req.body;

  try {
    // gender must match enum
    if (gender) {
      const allowed = ["MALE", "FEMALE", "OTHER"];
      if (!allowed.includes(gender)) {
        return res.status(400).json({ message: "Invalid gender value" });
      }
    }

    // birthdate must be a valid ISO date string → convert to Date
    if (birthdate) {
      const parsed = new Date(birthdate);
      if (isNaN(parsed.getTime())) {
        return res.status(400).json({ message: "Invalid birthdate format" });
      }
      birthdate = parsed;
    }

    const updated = await updateUserProfile(req.user.id, {
      firstName,
      lastName,
      gender,
      birthdate
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
};
