// ==============================================
// AUTH MIDDLEWARE (JWT Verification & Authorization)
// File: src/middleware/auth.middleware.js
// ==============================================

const { verifyAccessToken } = require('../utils/jwt');

/**
 * MIDDLEWARE: Xác thực JWT (verifyToken)
 *
 * Luồng xử lý:
 * 1. Lấy accessToken từ req.cookies.accessToken
 * 2. Không có token → 401 Unauthorized
 * 3. Token không hợp lệ hoặc hết hạn → 403 Forbidden
 * 4. Token hợp lệ → gán req.user = decoded payload → next()
 */
const verifyToken = (req, res, next) => {
  try {
    // Bước 1: Lấy accessToken từ cookie
    const token = req.cookies.accessToken;

    // Bước 2: Kiểm tra token có tồn tại không
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy token xác thực. Vui lòng đăng nhập.',
      });
    }

    // Bước 3: Verify token và decode payload
    const decoded = verifyAccessToken(token);

    // Bước 4: Gán decoded payload vào req.user để sử dụng ở các middleware/controller tiếp theo
    req.user = decoded;

    // Cho phép request tiếp tục
    next();
  } catch (error) {
    // Token không hợp lệ hoặc đã hết hạn
    return res.status(403).json({
      success: false,
      message: 'Token không hợp lệ hoặc đã hết hạn.',
    });
  }
};

/**
 * MIDDLEWARE: Phân quyền (authorize)
 *
 * Nhận vào danh sách roles được phép truy cập endpoint
 * Kiểm tra req.user.role (được gán bởi verifyToken) có nằm trong danh sách không
 *
 * Cách sử dụng:
 *   router.get('/admin', verifyToken, authorize('admin'), controller)
 *   router.get('/profile', verifyToken, authorize('user', 'admin'), controller)
 *
 * @param  {...string} roles - Danh sách role được phép (VD: 'admin', 'user')
 * @returns {Function} Middleware function
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    // Kiểm tra req.user đã được gán bởi verifyToken chưa
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy thông tin xác thực.',
      });
    }

    // Kiểm tra role của user có nằm trong danh sách roles được phép không
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền thực hiện hành động này.',
      });
    }

    // Role hợp lệ → cho phép tiếp tục
    next();
  };
};

module.exports = { verifyToken, authorize };
