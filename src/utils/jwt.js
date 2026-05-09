// ==============================================
// JWT UTILITY FUNCTIONS
// File: src/utils/jwt.js
// ==============================================

const jwt = require('jsonwebtoken');

/**
 * Tạo Access Token
 * - Payload chứa: id, email, role của user
 * - Thời gian sống: 15 phút
 * - Ký bằng ACCESS_TOKEN_SECRET từ .env
 *
 * @param {Object} user - User object từ database
 * @returns {string} JWT access token
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: '15m' }
  );
};

/**
 * Tạo Refresh Token
 * - Payload chỉ chứa: id của user (tối giản để bảo mật)
 * - Thời gian sống: 7 ngày
 * - Ký bằng REFRESH_TOKEN_SECRET từ .env
 *
 * @param {Object} user - User object từ database
 * @returns {string} JWT refresh token
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Verify Access Token
 * - Giải mã và xác thực access token
 *
 * @param {string} token - JWT access token cần verify
 * @returns {Object} Decoded payload nếu hợp lệ
 * @throws {Error} Nếu token không hợp lệ hoặc hết hạn
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
};

/**
 * Verify Refresh Token
 * - Giải mã và xác thực refresh token
 *
 * @param {string} token - JWT refresh token cần verify
 * @returns {Object} Decoded payload nếu hợp lệ
 * @throws {Error} Nếu token không hợp lệ hoặc hết hạn
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
