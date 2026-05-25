const requireLogin = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).send("Người dùng chưa đăng nhập!");
  }
  next();
};
module.exports = requireLogin;
