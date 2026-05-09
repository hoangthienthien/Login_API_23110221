// ==============================================
// FRONTEND JAVASCRIPT - Login API Client
// File: public/js/app.js
// ==============================================

const API_BASE = '/api';

// ====== DOM ELEMENTS ======
const loginPage = document.getElementById('login-page');
const profilePage = document.getElementById('profile-page');
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');
const loginAlert = document.getElementById('login-alert');
const loginBtn = document.getElementById('login-btn');
const btnText = loginBtn.querySelector('.btn-text');
const btnLoader = loginBtn.querySelector('.btn-loader');
const togglePasswordBtn = document.getElementById('toggle-password');
const profileContent = document.getElementById('profile-content');
const profileRoleBadge = document.getElementById('profile-role-badge');
const profileAlert = document.getElementById('profile-alert');
const refreshTokenBtn = document.getElementById('refresh-token-btn');
const logoutBtn = document.getElementById('logout-btn');

// ==============================================
// UTILITY FUNCTIONS
// ==============================================

/**
 * Hiển thị/ẩn trang
 */
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  page.classList.add('active');
}

/**
 * Hiện alert message
 */
function showAlert(element, message, type = 'error') {
  element.textContent = message;
  element.className = `alert alert-${type}`;
  element.classList.remove('hidden');

  // Tự ẩn sau 5 giây
  setTimeout(() => {
    element.classList.add('hidden');
  }, 5000);
}

/**
 * Ẩn alert
 */
function hideAlert(element) {
  element.classList.add('hidden');
}

/**
 * Set loading state cho button login
 */
function setLoading(isLoading) {
  loginBtn.disabled = isLoading;
  if (isLoading) {
    btnText.textContent = 'Đang đăng nhập...';
    btnLoader.classList.remove('hidden');
  } else {
    btnText.textContent = 'Đăng nhập';
    btnLoader.classList.add('hidden');
  }
}

/**
 * Clear validation errors
 */
function clearErrors() {
  emailError.textContent = '';
  passwordError.textContent = '';
  emailInput.classList.remove('input-error');
  passwordInput.classList.remove('input-error');
  hideAlert(loginAlert);
}

/**
 * Gọi API helper
 */
async function apiCall(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // Gửi cookies kèm request
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`${API_BASE}${url}`, options);
  const data = await response.json();
  return { status: response.status, data };
}

// ==============================================
// TOGGLE PASSWORD VISIBILITY
// ==============================================
togglePasswordBtn.addEventListener('click', () => {
  const isPassword = passwordInput.type === 'password';
  passwordInput.type = isPassword ? 'text' : 'password';
  togglePasswordBtn.textContent = isPassword ? '🙈' : '👁️';
});

// ==============================================
// LOGIN FORM SUBMIT
// ==============================================
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  // ====== CLIENT-SIDE VALIDATION ======
  let hasError = false;

  if (!email) {
    emailError.textContent = 'Email không được để trống';
    emailInput.classList.add('input-error');
    hasError = true;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailError.textContent = 'Email không đúng định dạng';
    emailInput.classList.add('input-error');
    hasError = true;
  }

  if (!password) {
    passwordError.textContent = 'Mật khẩu không được để trống';
    passwordInput.classList.add('input-error');
    hasError = true;
  } else if (password.length < 6) {
    passwordError.textContent = 'Mật khẩu phải có tối thiểu 6 ký tự';
    passwordInput.classList.add('input-error');
    hasError = true;
  }

  if (hasError) return;

  // ====== GỌI API LOGIN ======
  setLoading(true);

  try {
    const { status, data } = await apiCall('/auth/login', 'POST', { email, password });

    if (data.success) {
      // Đăng nhập thành công → chuyển sang trang profile
      showAlert(loginAlert, '✅ ' + data.message, 'success');
      
      // Lưu role để biết fetch profile nào
      sessionStorage.setItem('userRole', data.data.role);

      setTimeout(() => {
        loadProfile(data.data.role);
      }, 600);
    } else {
      // Xử lý lỗi validation từ server
      if (data.errors && data.errors.length > 0) {
        data.errors.forEach(err => {
          if (err.field === 'email') {
            emailError.textContent = err.message;
            emailInput.classList.add('input-error');
          }
          if (err.field === 'password') {
            passwordError.textContent = err.message;
            passwordInput.classList.add('input-error');
          }
        });
      } else {
        showAlert(loginAlert, data.message, 'error');
      }
    }
  } catch (error) {
    showAlert(loginAlert, 'Lỗi kết nối server. Vui lòng thử lại.', 'error');
  } finally {
    setLoading(false);
  }
});

// ==============================================
// LOAD PROFILE
// ==============================================
async function loadProfile(role) {
  try {
    // Chọn endpoint dựa trên role
    const endpoint = role === 'admin' ? '/admin/profile' : '/user/profile';
    const { status, data } = await apiCall(endpoint);

    if (data.success) {
      const user = data.data.user;

      // Render role badge
      const badgeClass = user.role === 'admin' ? 'role-admin' : 'role-user';
      profileRoleBadge.innerHTML = `<span class="role-badge ${badgeClass}">${user.role.toUpperCase()}</span>`;

      // Render profile info
      profileContent.innerHTML = `
        <div class="profile-row">
          <span class="label">Username</span>
          <span class="value">${user.username}</span>
        </div>
        <div class="profile-row">
          <span class="label">Email</span>
          <span class="value">${user.email}</span>
        </div>
        <div class="profile-row">
          <span class="label">Role</span>
          <span class="value"><span class="role-badge ${badgeClass}">${user.role}</span></span>
        </div>
        <div class="profile-row">
          <span class="label">Trạng thái</span>
          <span class="value">${user.isActive ? '✅ Đã kích hoạt' : '❌ Chưa kích hoạt'}</span>
        </div>
        <div class="profile-row">
          <span class="label">Ngày tạo</span>
          <span class="value">${new Date(user.createdAt).toLocaleDateString('vi-VN')}</span>
        </div>
      `;

      // Chuyển sang trang profile
      showPage(profilePage);
    } else {
      // Token hết hạn hoặc lỗi → quay lại login
      showPage(loginPage);
      showAlert(loginAlert, 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.', 'error');
    }
  } catch (error) {
    showPage(loginPage);
    showAlert(loginAlert, 'Lỗi kết nối server.', 'error');
  }
}

// ==============================================
// REFRESH TOKEN
// ==============================================
refreshTokenBtn.addEventListener('click', async () => {
  try {
    const { status, data } = await apiCall('/auth/refresh', 'POST');

    if (data.success) {
      showAlert(profileAlert, '✅ ' + data.message, 'success');
    } else {
      showAlert(profileAlert, data.message, 'error');
      // Nếu refresh thất bại → quay về login
      if (status === 401 || status === 403) {
        setTimeout(() => {
          showPage(loginPage);
          loginForm.reset();
        }, 1500);
      }
    }
  } catch (error) {
    showAlert(profileAlert, 'Lỗi kết nối server.', 'error');
  }
});

// ==============================================
// LOGOUT
// ==============================================
logoutBtn.addEventListener('click', async () => {
  try {
    const { status, data } = await apiCall('/auth/logout', 'POST');

    // Xóa session storage
    sessionStorage.removeItem('userRole');

    // Quay lại trang login
    showPage(loginPage);
    loginForm.reset();
    clearErrors();
    showAlert(loginAlert, '✅ Đăng xuất thành công', 'success');
  } catch (error) {
    // Vẫn quay về login dù lỗi
    showPage(loginPage);
    loginForm.reset();
  }
});

// ==============================================
// CLEAR ERRORS ON INPUT
// ==============================================
emailInput.addEventListener('input', () => {
  emailError.textContent = '';
  emailInput.classList.remove('input-error');
});

passwordInput.addEventListener('input', () => {
  passwordError.textContent = '';
  passwordInput.classList.remove('input-error');
});
