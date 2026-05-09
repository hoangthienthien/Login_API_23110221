// ==============================================
// PROFILE ROUTES (User Profile & Admin Profile)
// File: src/routes/profile.routes.js
// ==============================================

const express = require('express');
const { verifyToken, authorize } = require('../middleware/auth.middleware');
const { getProfile } = require('../controllers/auth.controller');

const router = express.Router();

// ==============================================
// ROUTES
// ==============================================

/**
 * GET /api/user/profile
 * - Xem profile của user thường hoặc admin
 * - Yêu cầu: đã đăng nhập (verifyToken)
 * - Quyền: role 'user' hoặc 'admin' đều được phép
 */
router.get(
  '/user/profile',
  verifyToken,
  authorize('user', 'admin'),
  getProfile
);

/**
 * GET /api/admin/profile
 * - Xem profile admin
 * - Yêu cầu: đã đăng nhập (verifyToken)
 * - Quyền: chỉ role 'admin' mới được phép
 */
router.get(
  '/admin/profile',
  verifyToken,
  authorize('admin'),
  getProfile
);

module.exports = router;
