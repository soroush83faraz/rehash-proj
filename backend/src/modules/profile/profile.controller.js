const { message } = require('../../config/prisma.js');
const {
  getUserProfile,
  updateUserProfile,
  getFavoriteActivities,
  setFavoriteActivities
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


module.exports.setFavoriteActivities = async(req, res, next)=>{

  try{
    const userId = req.user.id;
    const {activityIds} = req.body;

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


  }catch(err){
    next(err)
  }


};

module.exports.getFavoriteActivities = async (req, res, next) => {

  try{
    const userId = req.user.id;

    const activities = await getFavoriteActivities(userId);

    res.status(200).json({
      message: "فعالیت های مورد علاقه کاربر با موفقیت دریافت شد",
      data   : activities
    });

  }catch(err){
    next(err);
  }
};