const {
  getUser,
  softDeleteUserService,
  updateUserPasswordService
} = require("./user.service");

module.exports.getUserInfo = async (req, res, next) => {
  try {
    const user = await getUser(req.user.id);
    return res.json(user);
  } catch (err) {
    next(err);
  }
};

module.exports.softDeleteUser = async (req, res, next) => {
  try {
    await softDeleteUserService(req.user.id);
    return res.json({ message: "کاربر غیرفعال شد" });
  } catch (err) {
    next(err);
  }
};

module.exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    await updateUserPasswordService(req.user.id, currentPassword, newPassword);

    return res.json({ message: "پسورد آپدیت شد" });
  } catch (err) {
    next(err);
  }
};
