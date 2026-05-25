const express = require("express");
const User = require("../db/userModel");
const Photo = require("../db/photoModel");
const router = express.Router();
const mongoose = require("mongoose");
const requireLogin = require("../middleware/auth");
// đăng kí
router.post("/", async (req, res) => {
  try {
    const {
      login_name,
      password,
      first_name,
      last_name,
      location,
      description,
      occupation,
    } = req.body;
    if (!login_name || login_name.trim() === "") {
      return res.status(400).send("Tên đăng nhập không được để trống");
    }
    if (!password || password.trim() === "") {
      return res.status(400).send("Mật khẩu không được để trống");
    }
    if (!first_name || first_name.trim() === "") {
      return res.status(400).send("first_name không được để trống");
    }

    if (!last_name || last_name.trim() === "") {
      return res.status(400).send("last_name không được để trống");
    }

    const existingUser = await User.findOne({
      login_name: login_name.trim(),
    });

    if (existingUser) {
      return res.status(400).send("login_name đã tồn tại");
    }
    const newUser = await User.create({
      login_name: login_name.trim(),
      password,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      location: location || "",
      description: description || "",
      occupation: occupation || "",
    });
    return res.status(200).json({
      _id: newUser._id,
      login_name: newUser.login_name,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      location: newUser.location,
      description: newUser.description,
      occupation: newUser.occupation,
    });
  } catch (error) {
    console.log("Đăng kí thất bại", error);
    return res.status(500).send("Lỗi server khi đăng ký");
  }
});

// thêm middleware trước đăng kí
router.use(requireLogin);

// Lấy danh sách người dùng
router.get("/list", async (req, res) => {
  try {
    const users = await User.find({}).select("_id first_name last_name").lean();

    const photos = await Photo.find({}).select("_id user_id comments").lean();

    const photoCountMap = {};
    const commentCountMap = {};

    users.forEach((user) => {
      photoCountMap[String(user._id)] = 0;
      commentCountMap[String(user._id)] = 0;
    });

    photos.forEach((photo) => {
      const photoOwnerId = String(photo.user_id);

      if (photoCountMap[photoOwnerId] !== undefined) {
        photoCountMap[photoOwnerId] += 1;
      }

      (photo.comments || []).forEach((comment) => {
        const commentUserId = String(comment.user_id);

        if (commentCountMap[commentUserId] !== undefined) {
          commentCountMap[commentUserId] += 1;
        }
      });
    });

    const result = users.map((user) => ({
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      photo_count: photoCountMap[String(user._id)] || 0,
      comment_count: commentCountMap[String(user._id)] || 0,
    }));

    return res.status(200).json(result);
  } catch (error) {
    console.log("Lỗi lấy danh sách user:", error);
    return res.status(500).json({
      message: "Lỗi server",
    });
  }
});

// Lấy thông tin chi tiết 1 người dùng
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "User id không hợp lệ",
      });
    }
    const user = await User.findById(id)
      .select("_id first_name last_name location description occupation")
      .lean();
    if (!user) {
      return res.status(400).json({
        message: "Không tìm thấy user với id đã cung cấp",
      });
    }
    return res.status(200).json(user);
  } catch (error) {
    console.log(">>>>", error);
    return res.status(500).json({
      message: "Lỗi server",
    });
  }
});

module.exports = router;
