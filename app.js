// ==============================================
// MAIN APPLICATION ENTRY POINT
// File: app.js
// ==============================================

// Load biến môi trường từ file .env (phải gọi đầu tiên)
require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./src/config/db');
const authRoutes = require('./src/routes/auth.routes');
const profileRoutes = require('./src/routes/profile.routes');

// Khởi tạo Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ==============================================
// MIDDLEWARE TOÀN CỤC (Global Middleware)
// ==============================================

// CORS - Cho phép cross-origin requests
// Cấu hình credentials: true để cho phép gửi/nhận cookies
app.use(
  cors({
    origin: true, // Cho phép tất cả origin trong development
    credentials: true, // Cho phép gửi cookies cross-origin
  })
);

// Parse JSON body trong request
app.use(express.json());

// Parse URL-encoded body (form data)
app.use(express.urlencoded({ extended: true }));

// Parse cookies từ request headers
app.use(cookieParser());

// Serve static files (frontend) từ thư mục public
app.use(express.static(path.join(__dirname, 'public')));

// ==============================================
// ROUTES
// ==============================================

// Auth routes: /api/auth/login, /api/auth/refresh, /api/auth/logout
app.use('/api/auth', authRoutes);

// Profile routes: /api/user/profile, /api/admin/profile
app.use('/api', profileRoutes);

// ==============================================
// ROOT ENDPOINT - Serve giao diện frontend
// ==============================================
// File index.html đã được serve tự động bởi express.static

// ==============================================
// 404 HANDLER - Xử lý route không tồn tại
// ==============================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} không tồn tại.`,
  });
});

// ==============================================
// GLOBAL ERROR HANDLER - Xử lý lỗi toàn cục
// ==============================================
app.use((err, req, res, next) => {
  console.error('Global Error:', err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi server nội bộ.',
  });
});

// ==============================================
// KẾT NỐI DATABASE VÀ KHỞI ĐỘNG SERVER
// ==============================================
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
    console.log(`📌 Môi trường: ${process.env.NODE_ENV || 'development'}`);
  });
});
