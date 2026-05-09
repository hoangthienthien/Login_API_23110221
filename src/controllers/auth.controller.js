// ==============================================
// AUTH CONTROLLER (Login, Refresh Token, Logout)
// File: src/controllers/auth.controller.js
// ==============================================

const User = require('../models/user.model');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');

// ==============================================
// Cấu hình cookie chung cho accessToken và refreshToken
// ==============================================
const cookieOptions = (maxAge) => ({
  httpOnly: true, // Không cho phép JavaScript truy cập cookie (chống XSS)
  secure: process.env.NODE_ENV === 'production', // Chỉ gửi qua HTTPS khi production
  sameSite: 'strict', // Chống CSRF attack
  maxAge, // Thời gian sống của cookie (milliseconds)
});

// ==============================================
// CONTROLLER: Đăng nhập
// POST /api/auth/login
// ==============================================
/**
 * Luồng xử lý đăng nhập:
 * Bước 1: Validate input (đã xử lý bởi express-validator ở route)
 * Bước 2: Rate limit (đã xử lý bởi express-rate-limit ở route)
 * Bước 3: Tìm user theo email trong MongoDB
 * Bước 4: Kiểm tra isActive === true
 * Bước 5: So sánh password với bcrypt
 * Bước 6-7: Tạo accessToken và refreshToken
 * Bước 8: Lưu refreshToken vào DB
 * Bước 9: Set HttpOnly Cookies
 * Bước 10: Trả về response thành công
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Bước 3: Tìm user theo email trong MongoDB
    // Cần lấy password để so sánh (mặc dù thường sẽ select('-password'))
    const user = await User.findOne({ email });

    // Không tìm thấy user → 401
    // KHÔNG tiết lộ field nào sai vì lý do bảo mật
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác',
      });
    }

    // Bước 4: Kiểm tra tài khoản đã kích hoạt chưa
    // (Dành cho flow Register có OTP của nhóm)
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản chưa được kích hoạt',
      });
    }

    // Bước 5: So sánh password người dùng nhập với hash trong DB
    const isPasswordMatch = await user.comparePassword(password);

    // Password sai → 401 (cùng message với email sai để bảo mật)
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác',
      });
    }

    // Bước 6: Tạo Access Token (JWT, expires 15m, payload: id, email, role)
    const accessToken = generateAccessToken(user);

    // Bước 7: Tạo Refresh Token (JWT, expires 7d, payload: id)
    const refreshToken = generateRefreshToken(user);

    // Bước 8: Lưu refreshToken vào DB (field refreshToken của User)
    // Dùng cho token rotation và chống reuse attack
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    // Bước 9: Set HttpOnly Cookies
    // accessToken: maxAge 15 phút (15 * 60 * 1000 ms)
    res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));

    // refreshToken: maxAge 7 ngày (7 * 24 * 60 * 60 * 1000 ms)
    res.cookie('refreshToken', refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

    // Bước 10: Trả về response thành công
    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        role: user.role,
        redirectUrl: user.role === 'admin' ? '/admin/profile' : '/user/profile',
      },
    });
  } catch (error) {
    console.error('Login Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server. Vui lòng thử lại sau.',
    });
  }
};

// ==============================================
// CONTROLLER: Refresh Token
// POST /api/auth/refresh
// ==============================================
/**
 * Luồng xử lý refresh token:
 * 1. Lấy refreshToken từ cookie
 * 2. Verify refreshToken
 * 3. Tìm user trong DB theo id từ token payload
 * 4. Kiểm tra refreshToken trong DB có khớp với token gửi lên không (chống reuse attack)
 * 5. Tạo cặp token mới (token rotation)
 * 6. Xóa token cũ, lưu token mới vào DB
 * 7. Set cookie mới
 * 8. Trả về response thành công
 */
const refreshToken = async (req, res) => {
  try {
    // Bước 1: Lấy refreshToken từ cookie
    const token = req.cookies.refreshToken;

    // Không có refreshToken → 401
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy refresh token. Vui lòng đăng nhập lại.',
      });
    }

    // Bước 2: Verify refreshToken
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch (error) {
      // Token hết hạn hoặc không hợp lệ → 403
      return res.status(403).json({
        success: false,
        message: 'Refresh token không hợp lệ hoặc đã hết hạn.',
      });
    }

    // Bước 3: Tìm user trong DB theo id
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Người dùng không tồn tại.',
      });
    }

    // Bước 4: Chống REUSE ATTACK
    // Kiểm tra refreshToken trong DB có khớp với token gửi lên không
    if (user.refreshToken !== token) {
      // Token không khớp → có thể bị đánh cắp → xóa token trong DB để bảo vệ
      user.refreshToken = null;
      await user.save({ validateBeforeSave: false });

      return res.status(403).json({
        success: false,
        message: 'Refresh token đã được sử dụng. Vui lòng đăng nhập lại.',
      });
    }

    // Bước 5: TOKEN ROTATION - Tạo cặp token mới
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Bước 6: Lưu refresh token mới vào DB (thay thế token cũ)
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    // Bước 7: Set cookie mới
    res.cookie('accessToken', newAccessToken, cookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', newRefreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

    // Bước 8: Trả về response thành công
    return res.status(200).json({
      success: true,
      message: 'Token đã được làm mới thành công.',
    });
  } catch (error) {
    console.error('Refresh Token Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server. Vui lòng thử lại sau.',
    });
  }
};

// ==============================================
// CONTROLLER: Đăng xuất
// POST /api/auth/logout
// ==============================================
/**
 * Luồng xử lý đăng xuất:
 * 1. Lấy refreshToken từ cookie
 * 2. Tìm user theo refreshToken và xóa refreshToken trong DB
 * 3. Xóa cookies (accessToken + refreshToken)
 * 4. Trả về response thành công
 */
const logout = async (req, res) => {
  try {
    // Bước 1: Lấy refreshToken từ cookie
    const token = req.cookies.refreshToken;

    // Bước 2: Nếu có token → tìm user và xóa refreshToken trong DB
    if (token) {
      await User.findOneAndUpdate(
        { refreshToken: token },
        { refreshToken: null }
      );
    }

    // Bước 3: Xóa cookies
    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    // Bước 4: Trả về response thành công
    return res.status(200).json({
      success: true,
      message: 'Đăng xuất thành công.',
    });
  } catch (error) {
    console.error('Logout Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server. Vui lòng thử lại sau.',
    });
  }
};

// ==============================================
// CONTROLLER: Xem profile (dùng chung cho user và admin)
// GET /api/user/profile hoặc GET /api/admin/profile
// ==============================================
/**
 * Luồng xử lý:
 * 1. Lấy user id từ req.user (đã được gán bởi verifyToken middleware)
 * 2. Query user từ DB, loại bỏ password và refreshToken
 * 3. Trả về thông tin user
 */
const getProfile = async (req, res) => {
  try {
    // Lấy user từ DB, KHÔNG trả về password và refreshToken
    const user = await User.findById(req.user.id).select(
      '-password -refreshToken'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lấy thông tin profile thành công.',
      data: { user },
    });
  } catch (error) {
    console.error('Get Profile Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server. Vui lòng thử lại sau.',
    });
  }
};

module.exports = { login, refreshToken, logout, getProfile };
