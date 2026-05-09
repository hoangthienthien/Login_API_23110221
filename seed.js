// ==============================================
// SEED DATA - Tạo dữ liệu mẫu để test
// File: seed.js
// Chạy: node seed.js
// ==============================================

require('dotenv').config();

const mongoose = require('mongoose');
const User = require('./src/models/user.model');

/**
 * Tạo 2 user mẫu để test:
 * 1. User thường: user@test.com / 123456
 * 2. Admin: admin@test.com / 123456
 *
 * Cả 2 đều có isActive: true để có thể đăng nhập ngay
 */
const seedUsers = [
  {
    username: 'Test User',
    email: 'user@test.com',
    password: '123456',
    role: 'user',
    isActive: true,
  },
  {
    username: 'Admin User',
    email: 'admin@test.com',
    password: '123456',
    role: 'admin',
    isActive: true,
  },
];

const seedDB = async () => {
  try {
    // Kết nối đến MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Kết nối MongoDB thành công');

    // Xóa tất cả user cũ (reset data)
    await User.deleteMany({});
    console.log('🗑️  Đã xóa tất cả user cũ');

    // Tạo user mới từ seed data
    // Password sẽ tự động được hash nhờ pre('save') hook trong User model
    const createdUsers = await User.create(seedUsers);

    console.log('✅ Đã tạo dữ liệu mẫu:');
    createdUsers.forEach((user) => {
      console.log(`   📧 ${user.email} | Role: ${user.role} | Active: ${user.isActive}`);
    });

    console.log('\n🎯 Thông tin đăng nhập test:');
    console.log('   User:  user@test.com  / 123456');
    console.log('   Admin: admin@test.com / 123456');

    // Ngắt kết nối và thoát
    await mongoose.disconnect();
    console.log('\n✅ Seed hoàn tất. Đã ngắt kết nối MongoDB.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed Error:', error.message);
    process.exit(1);
  }
};

// Chạy seed
seedDB();
