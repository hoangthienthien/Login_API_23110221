# Login API - JWT Authentication

## 📝 Mô tả
API đăng nhập sử dụng JWT (Access Token + Refresh Token) với Express.js và MongoDB Atlas.

## 🛠️ Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Authentication:** JWT (accessToken + refreshToken)
- **Password Hashing:** bcryptjs
- **Validation:** express-validator
- **Rate Limiting:** express-rate-limit

## 📁 Cấu trúc thư mục
```
login-api/
├── src/
│   ├── config/
│   │   └── db.js                  # Kết nối MongoDB
│   ├── controllers/
│   │   └── auth.controller.js     # Logic: login, refresh, logout, getProfile
│   ├── middleware/
│   │   ├── auth.middleware.js      # verifyToken + authorize (phân quyền)
│   │   └── validate.middleware.js  # Xử lý lỗi validation
│   ├── models/
│   │   └── user.model.js          # Schema User + hash password + comparePassword
│   ├── routes/
│   │   ├── auth.routes.js         # Routes: login, refresh, logout
│   │   └── profile.routes.js      # Routes: user/admin profile
│   └── utils/
│       └── jwt.js                 # Generate/Verify JWT tokens
├── app.js                         # Entry point
├── seed.js                        # Tạo dữ liệu test
├── .env                           # Biến môi trường (KHÔNG push lên Git)
├── .env.example                   # File mẫu .env
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Hướng dẫn cài đặt & chạy

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Cấu hình môi trường
Copy file `.env.example` thành `.env` và điền thông tin thực tế:
```bash
cp .env.example .env
```

Chỉnh sửa file `.env`:
```
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/login_api_db
ACCESS_TOKEN_SECRET=your_access_token_secret_here
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here
NODE_ENV=development
```

### 3. Tạo dữ liệu test (Seed)
```bash
npm run seed
```
Sẽ tạo 2 tài khoản:
- **User:** `user@test.com` / `123456`
- **Admin:** `admin@test.com` / `123456`

### 4. Chạy server
```bash
# Development (auto-reload với nodemon)
npm run dev

# Production
npm start
```

Server sẽ chạy tại: `http://localhost:3000`

## 📌 API Endpoints

### Authentication
| Method | Endpoint | Mô tả |
|--------|----------|--------|
| POST | `/api/auth/login` | Đăng nhập |
| POST | `/api/auth/refresh` | Làm mới token |
| POST | `/api/auth/logout` | Đăng xuất |

### Profile (yêu cầu đăng nhập)
| Method | Endpoint | Quyền | Mô tả |
|--------|----------|-------|--------|
| GET | `/api/user/profile` | user, admin | Xem profile |
| GET | `/api/admin/profile` | admin | Xem profile admin |

## 🧪 Hướng dẫn test với Postman

### 1. Đăng nhập
```
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "user@test.com",
  "password": "123456"
}
```
**Response (200):**
```json
{
  "success": true,
  "message": "Đăng nhập thành công",
  "data": {
    "role": "user",
    "redirectUrl": "/user/profile"
  }
}
```
> ⚠️ Cookies (accessToken, refreshToken) sẽ được set tự động.

### 2. Xem Profile
```
GET http://localhost:3000/api/user/profile
```
> Cookie sẽ tự gửi kèm nếu dùng Postman.

### 3. Làm mới Token
```
POST http://localhost:3000/api/auth/refresh
```

### 4. Đăng xuất
```
POST http://localhost:3000/api/auth/logout
```

### 5. Test đăng nhập Admin
```
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@test.com",
  "password": "123456"
}
```
Sau đó truy cập:
```
GET http://localhost:3000/api/admin/profile
```

## 🔒 Bảo mật
- Password được hash bằng **bcrypt** (12 rounds)
- JWT tokens lưu trong **HttpOnly Cookies** (chống XSS)
- Cookie `sameSite: 'strict'` (chống CSRF)
- **Rate limiting** trên endpoint login (5 req/15 phút)
- Refresh Token **Rotation** (tạo token mới mỗi lần refresh)
- Chống **Reuse Attack** (kiểm tra token trong DB)
- Thông báo lỗi login **KHÔNG tiết lộ** field nào sai
- Không bao giờ trả **password** hoặc **refreshToken** trong response
