const express = require("express");
const router = express.Router();

const User = require("../db/userModel");

// Đăng nhập
router.post("/login", async (req, res) => {
  try {
    const { login_name, password } = req.body;
    if (!login_name || login_name.trim() === "") {
      return res.status(400).send("login_name không được để trống");
    }

    if (!password || password.trim() === "") {
      return res.status(400).send("password không được để trống");
    }

    const user = await User.findOne({
      login_name: login_name.trim(),
    });

    if (!user) {
      return res.status(400).send("Sai login_name");
    }

    if (user.password !== password) {
      return res.status(400).send("Sai password");
    }
    req.session.userId = user._id.toString();
    return res.status(200).json({
      _id: user._id,
      login_name: user.login_name,
      first_name: user.first_name,
      last_name: user.last_name,
    });
  } catch (error) {
    console.log("Lỗi đăng nhập", error);
    return res.status(500).send("Lỗi server khi đăng nhập");
  }
});

// Đăng xuất
router.post("/logout", (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(400).send("Người dùng chưa đăng nhập");
  }

  req.session.destroy((error) => {
    if (error) {
      return res.status(500).send("Đăng xuất thất bại");
    }

    return res.status(200).json({
      message: "Đăng xuất thành công",
    });
  });
});

module.exports = router;
