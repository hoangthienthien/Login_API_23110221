// ==============================================
// VALIDATION MIDDLEWARE
// File: src/middleware/validate.middleware.js
// ==============================================

const { validationResult } = require('express-validator');

/**
 * Middleware xử lý kết quả validation từ express-validator
 *
 * Cách hoạt động:
 * 1. Lấy kết quả validation từ request
 * 2. Nếu không có lỗi → next() để tiếp tục xử lý
 * 3. Nếu có lỗi → trả về 400 với danh sách lỗi cụ thể từng field
 *
 * Response format khi có lỗi:
 * {
 *   success: false,
 *   message: "Dữ liệu không hợp lệ",
 *   errors: [
 *     { field: "email", message: "Email không hợp lệ" },
 *     { field: "password", message: "Mật khẩu tối thiểu 6 ký tự" }
 *   ]
 * }
 */
const validate = (req, res, next) => {
  // Lấy danh sách lỗi validation từ request
  const errors = validationResult(req);

  // Nếu không có lỗi → cho phép request tiếp tục
  if (errors.isEmpty()) {
    return next();
  }

  // Nếu có lỗi → format lại và trả về 400 Bad Request
  const extractedErrors = errors.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return res.status(400).json({
    success: false,
    message: 'Dữ liệu không hợp lệ',
    errors: extractedErrors,
  });
};

module.exports = validate;
