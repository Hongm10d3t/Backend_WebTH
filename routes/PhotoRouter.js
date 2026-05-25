const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const requireLogin = require("../middleware/auth");
const Photo = require("../db/photoModel");
const User = require("../db/userModel");
const router = express.Router();

// cấu hình multer
const imagesDir = path.join(__dirname, "..", "images");

if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, imagesDir);
  },

  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// gắn middleware cho router
router.use(requireLogin);

// upload ảnh
router.post(
  "/photos/new",
  requireLogin,
  upload.single("uploadedphoto"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).send("Không có file ảnh trong request");
      }

      const newPhoto = await Photo.create({
        file_name: req.file.filename,
        date_time: new Date(),
        user_id: req.session.userId,
        comments: [],
      });

      return res.status(200).json({
        _id: newPhoto._id,
        file_name: newPhoto.file_name,
        date_time: newPhoto.date_time,
        user_id: newPhoto.user_id,
        comments: newPhoto.comments,
      });
    } catch (error) {
      console.log("Lỗi upload ảnh:", error);
      return res.status(500).send("Lỗi server khi upload ảnh");
    }
  }
);
// thêm comment cho 1 photo
router.post("/commentsOfPhoto/:photo_id", async (req, res) => {
  try {
    const { photo_id } = req.params;
    const { comment } = req.body;
    // console.log(">>>>", photo_id, comment);
    // không được comment rỗng
    if (!comment || comment.trim() === "") {
      return res.status(400).send("Comment không được để trống");
    }
    // tìm ảnh theo _id
    const photo = await Photo.findById(photo_id);
    if (!photo) {
      return res.status(404).send("Không tìm thấy ảnh");
    }
    // comment
    const newComment = {
      comment: comment.trim(),
      date_time: new Date(),
      user_id: req.session.userId,
    };
    // thêm comment
    photo.comments.push(newComment);
    await photo.save();
    // lấy thông tin user nếu cần
    const user = await User.findById(req.session.userId)
      .select("_id first_name last_name")
      .lean();
    return res.status(200).json({
      message: "Thêm bình luận thành công",
      comment: {
        _id: photo.comments[photo.comments.length - 1]._id,
        comment: newComment.comment,
        date_time: newComment.date_time,
        user: user,
      },
    });
  } catch (error) {
    console.log("Lỗi thêm comment", error);
    return res.status(500).send("Lỗi server khi thêm comment");
  }
});

// lấy tất cả ảnh của User
router.get("/photosOfUser/:id", async (req, res) => {
  try {
    const userId = req.params.id;

    // Kiểm tra format ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        message: "User id không hợp lệ",
      });
    }

    // Kiểm tra user có tồn tại không
    const existedUser = await User.findById(userId).select("_id").lean();
    if (!existedUser) {
      return res.status(400).json({
        message: "Không tìm thấy user",
      });
    }

    // Lấy các ảnh của user
    const photos = await Photo.find({ user_id: userId })
      .select("_id user_id comments file_name date_time")
      .lean();

    // Gom tất cả user_id trong comments
    const commentUserIds = [
      ...new Set(
        photos.flatMap((photo) =>
          (photo.comments || []).map((comment) => String(comment.user_id))
        )
      ),
    ];

    // Lấy thông tin tối thiểu của các user đã comment
    const commentUsers = await User.find({ _id: { $in: commentUserIds } })
      .select("_id first_name last_name")
      .lean();

    const userMap = {};
    commentUsers.forEach((user) => {
      userMap[String(user._id)] = {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
      };
    });

    // Build lại response đúng format đề bài
    const result = photos.map((photo) => ({
      _id: photo._id,
      user_id: photo.user_id,
      file_name: photo.file_name,
      date_time: photo.date_time,
      comments: (photo.comments || []).map((comment) => ({
        _id: comment._id,
        comment: comment.comment,
        date_time: comment.date_time,
        user: userMap[String(comment.user_id)] || null,
      })),
    }));

    return res.status(200).json(result);
  } catch (error) {
    console.log(">>>>", error);
    return res.status(500).json({
      message: "Lỗi server",
    });
  }
});

module.exports = router;
