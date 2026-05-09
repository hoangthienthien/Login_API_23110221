// ==============================================
// USER MODEL (MongoDB/Mongoose)
// File: src/models/user.model.js
// ==============================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Schema User
 * - username: Tên người dùng
 * - email: Email (unique, lowercase, dùng làm login identifier)
 * - password: Mật khẩu (lưu dạng hash bcrypt)
 * - role: Vai trò (user | admin), mặc định 'user'
 * - isActive: Trạng thái kích hoạt tài khoản
 *   (Register flow sẽ set false, sau OTP kích hoạt mới set true)
 * - refreshToken: Lưu refresh token hiện tại (dùng cho token rotation & chống reuse)
 * - timestamps: Tự động tạo createdAt, updatedAt
 */
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username là bắt buộc'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email là bắt buộc'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password là bắt buộc'],
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    refreshToken: {
      type: String,
      default: null,
    },
  },
  {
    // Tự động thêm createdAt và updatedAt
    timestamps: true,
  }
);

// ==============================================
// HOOK: Hash password trước khi lưu vào DB
// Chỉ hash khi password bị thay đổi (tạo mới hoặc cập nhật password)
// ==============================================
userSchema.pre('save', async function (next) {
  // Nếu password không bị modified → bỏ qua, không hash lại
  if (!this.isModified('password')) return next();

  try {
    // Tạo salt với độ phức tạp 12 rounds
    const salt = await bcrypt.genSalt(12);
    // Hash password với salt
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// ==============================================
// METHOD: So sánh password người dùng nhập với hash trong DB
// Trả về true nếu khớp, false nếu không khớp
// ==============================================
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Tạo và export Model từ Schema
const User = mongoose.model('User', userSchema);

module.exports = User;
