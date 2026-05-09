// ==============================================
// CẤU HÌNH KẾT NỐI DATABASE (MongoDB Atlas)
// File: src/config/db.js
// ==============================================

const mongoose = require('mongoose');

/**
 * Hàm kết nối đến MongoDB Atlas
 * - Sử dụng connection string từ biến môi trường MONGODB_URI
 * - Xử lý lỗi kết nối và log thông tin kết nối thành công
 */
const connectDB = async () => {
  try {
    // Kết nối đến MongoDB Atlas với Mongoose
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Log lỗi chi tiết và thoát process nếu không kết nối được
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
