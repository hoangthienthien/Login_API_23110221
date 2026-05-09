// ==============================================
// AUTH ROUTES (Login, Refresh, Logout)
// File: src/routes/auth.routes.js
// ==============================================

const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const validate = require('../middleware/validate.middleware');
const { login, refreshToken, logout } = require('../controllers/auth.controller');

const router = express.Router();

// ==============================================
// RATE LIMITER cho endpoint login
// Giới hạn 5 request / 15 phút / IP
// Vượt quá → trả về 429 Too Many Requests
// ==============================================
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 5, // Tối đa 5 request trong 15 phút
  message: {
    success: false,
    message: 'Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau 15 phút.',
  },
  standardHeaders: true, // Trả về thông tin rate limit trong headers (RateLimit-*)
  legacyHeaders: false, // Tắt X-RateLimit-* headers (deprecated)
});

// ==============================================
// VALIDATION RULES cho endpoint login
// - email: không rỗng, đúng định dạng, normalizeEmail
// - password: không rỗng, tối thiểu 6 ký tự
// ==============================================
const loginValidation = [
  body('email')
    .notEmpty()
    .withMessage('Email không được để trống')
    .isEmail()
    .withMessage('Email không đúng định dạng')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Mật khẩu không được để trống')
    .isLength({ min: 6 })
    .withMessage('Mật khẩu phải có tối thiểu 6 ký tự'),
];

// ==============================================
// ROUTES
// ==============================================

// POST /api/auth/login
// Middleware chain: loginLimiter → loginValidation → validate → login controller
router.post('/login', loginLimiter, loginValidation, validate, login);

// POST /api/auth/refresh
// Làm mới token (rotation + chống reuse)
router.post('/refresh', refreshToken);

// POST /api/auth/logout
// Đăng xuất (xóa cookie + xóa refreshToken trong DB)
router.post('/logout', logout);

module.exports = router;
