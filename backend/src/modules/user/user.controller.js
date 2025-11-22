const {
  getUser,
  deleteUser,
  checkUserPassword,
  updateUserPassword
} = require("./user.service");

module.exports.getUserInfo = async (req, res, next) => {
  try {
    const user = await getUser(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json(user);
  } catch (err) {
    next(err);
  }
};

module.exports.softDeleteUser = async (req, res, next) => {
  try {
    await deleteUser(req.user.id);
    return res.json({ message: "User deactivated" });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ message: "User not found" });
    }
    next(err);
  }
};

module.exports.changePassword = async (req, res, next) => {
  const {newPassword } = req.body;

  // if (!oldPassword || !newPassword) {
  //   return res.status(400).json({ message: "Missing password fields" });
  // }

  try {
    // const valid = await checkUserPassword(req.user.id, oldPassword);
    // if (!valid) return res.status(401).json({ message: "Incorrect current password" });

    // const sameAsOld = await checkUserPassword(req.user.id, newPassword);
    // if (sameAsOld) {
    //   return res.status(400).json({ message: "New password must be different from old password" });
    // }

    await updateUserPassword(req.user.id, newPassword);
    return res.json({ message: "Password updated" });
  } catch (err) {
    next(err);
  }
};
