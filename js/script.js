(() => {
  const STORAGE_KEY = 'cliniccare_appointments';

  // Trạng thái sắp xếp ngày khám ('asc' = Tăng dần, 'desc' = Giảm dần)
  let sortOrder = 'asc';
  let lastCreatedCode = '';

  // DOM Elements
  const navBtns = document.querySelectorAll('.nav-btn');
  const viewSections = document.querySelectorAll('.view-section');
  const bookingForm = document.getElementById('bookingForm');
  const appointmentDateInput = document.getElementById('appointmentDate');
  const searchInput = document.getElementById('searchInput');
  const statusFilter = document.getElementById('statusFilter');
  const sortDateBtn = document.getElementById('sortDateBtn');
  const tableBody = document.getElementById('appointmentTableBody');

  // Modals & Toast
  const successModal = document.getElementById('successModal');
  const detailModal = document.getElementById('detailModal');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  /* ===== TIỆN ÍCH ===== */
  function getTodayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatDateVN(isoDate) {
    if (!isoDate) return '';
    const [yyyy, mm, dd] = isoDate.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2800);
  }

  // Tạo mã lịch hẹn theo cấu trúc: CC-[Mã Ngẫu nhiên 4 chữ số]-[NgàyThángNăm]
  function generateAppointmentCode(isoDate, existingList) {
    const [yyyy, mm, dd] = isoDate.split('-');
    const datePart = `${dd}${mm}${yyyy}`;
    let code = '';
    do {
      const random4 = Math.floor(1000 + Math.random() * 9000);
      code = `CC-${random4}-${datePart}`;
    } while (existingList.some((item) => item.code === code));
    return code;
  }

  /* ===== LOCAL STORAGE ===== */
  function getAppointments() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const sampleData = [
        {
          code: `CC-4821-${getTodayISO(1).split('-').reverse().join('')}`,
          fullName: 'Trần Minh Quân',
          phone: '0912345678',
          email: 'minhquan@gmail.com',
          department: 'Nội',
          date: getTodayISO(1),
          timeSlot: 'Sáng (08:00 - 11:30)',
          symptoms: 'Ho khan kéo dài 4 ngày, hơi đau rát cổ họng về đêm.',
          status: 'Chờ xác nhận',
          createdAt: new Date().toISOString()
        },
        {
          code: `CC-7390-${getTodayISO(2).split('-').reverse().join('')}`,
          fullName: 'Lê Thị Thu Hà',
          phone: '0987654321',
          email: 'thuha.le@gmail.com',
          department: 'Nhi',
          date: getTodayISO(2),
          timeSlot: 'Chiều (13:30 - 17:00)',
          symptoms: 'Bé 5 tuổi sốt nhẹ 38 độ, biếng ăn từ hôm qua.',
          status: 'Đã xác nhận',
          createdAt: new Date().toISOString()
        },
        {
          code: `CC-2156-${getTodayISO(0).split('-').reverse().join('')}`,
          fullName: 'Phạm Hoàng Nam',
          phone: '0905112233',
          email: 'hoangnam.pham@gmail.com',
          department: 'Răng Hàm Mặt',
          date: getTodayISO(0),
          timeSlot: 'Sáng (08:00 - 11:30)',
          symptoms: 'Đau nhức răng hàm dưới bên phải khi nhai.',
          status: 'Đã hủy',
          createdAt: new Date().toISOString()
        }
      ];
      saveAppointments(sampleData);
      return sampleData;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  function saveAppointments(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  /* ===== ĐIỀU HƯỚNG SPA ===== */
  function switchView(viewName) {
    viewSections.forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    navBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (viewName === 'home') updateDashboardStats();
    if (viewName === 'admin') renderTable();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('brandLogo').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('home');
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.goto));
  });

  document.querySelectorAll('[data-quick-dept]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('department').value = btn.dataset.quickDept;
      switchView('booking');
    });
  });

  /* ===== THỐNG KÊ TRANG CHỦ ===== */
  function updateDashboardStats() {
    const list = getAppointments();
    document.getElementById('statTotal').textContent = list.length;
    document.getElementById('statPending').textContent = list.filter((i) => i.status === 'Chờ xác nhận').length;
    document.getElementById('statConfirmed').textContent = list.filter((i) => i.status === 'Đã xác nhận').length;
    document.getElementById('statCancelled').textContent = list.filter((i) => i.status === 'Đã hủy').length;
  }

  /* ===== VALIDATION FORM ĐẶT LỊCH ===== */
  function setFieldError(inputId, errorId, message) {
    const inputEl = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (inputEl) inputEl.classList.toggle('invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
  }

  function clearAllErrors() {
    ['fullName', 'phone', 'email', 'department', 'appointmentDate', 'symptoms'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('invalid');
    });
    ['errFullName', 'errPhone', 'errEmail', 'errDepartment', 'errDate', 'errSlot', 'errSymptoms'].forEach((id) => {
      document.getElementById(id).textContent = '';
    });
  }

  function validateForm() {
    clearAllErrors();
    let isValid = true;

    const fullName = document.getElementById('fullName').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const department = document.getElementById('department').value;
    const date = appointmentDateInput.value;
    const timeSlotEl = document.querySelector('input[name="timeSlot"]:checked');
    const symptoms = document.getElementById('symptoms').value.trim();

    const phoneRegex = /^0\d{9}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const today = getTodayISO();

    if (!fullName) {
      setFieldError('fullName', 'errFullName', 'Vui lòng nhập họ tên bệnh nhân.');
      isValid = false;
    } else if (fullName.length < 2) {
      setFieldError('fullName', 'errFullName', 'Họ tên phải có ít nhất 2 ký tự.');
      isValid = false;
    }

    if (!phone) {
      setFieldError('phone', 'errPhone', 'Vui lòng nhập số điện thoại.');
      isValid = false;
    } else if (!phoneRegex.test(phone)) {
      setFieldError('phone', 'errPhone', 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.');
      isValid = false;
    }

    if (!email) {
      setFieldError('email', 'errEmail', 'Vui lòng nhập địa chỉ email.');
      isValid = false;
    } else if (!emailRegex.test(email)) {
      setFieldError('email', 'errEmail', 'Định dạng email không hợp lệ.');
      isValid = false;
    }

    if (!department) {
      setFieldError('department', 'errDepartment', 'Vui lòng chọn chuyên khoa khám.');
      isValid = false;
    }

    if (!date) {
      setFieldError('appointmentDate', 'errDate', 'Vui lòng chọn ngày khám.');
      isValid = false;
    } else if (date < today) {
      setFieldError('appointmentDate', 'errDate', 'Không được chọn ngày khám trong quá khứ.');
      isValid = false;
    }

    if (!timeSlotEl) {
      document.getElementById('errSlot').textContent = 'Vui lòng chọn khung giờ khám.';
      isValid = false;
    }

    if (!symptoms) {
      setFieldError('symptoms', 'errSymptoms', 'Vui lòng mô tả triệu chứng bệnh.');
      isValid = false;
    }

    if (!isValid) return null;

    return {
      fullName,
      phone,
      email,
      department,
      date,
      timeSlot: timeSlotEl.value,
      symptoms
    };
  }

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = validateForm();
    if (!formData) {
      showToast('Vui lòng kiểm tra lại các trường thông tin bị lỗi.');
      return;
    }

    const list = getAppointments();
    const code = generateAppointmentCode(formData.date, list);
    const newAppointment = {
      code,
      ...formData,
      status: 'Chờ xác nhận',
      createdAt: new Date().toISOString()
    };

    list.unshift(newAppointment);
    saveAppointments(list);
    updateDashboardStats();

    lastCreatedCode = code;
    openSuccessModal(newAppointment);

    bookingForm.reset();
    appointmentDateInput.min = getTodayISO();
    clearAllErrors();
  });

  document.getElementById('btnResetForm').addEventListener('click', () => {
    clearAllErrors();
  });

  /* ===== MODAL THÀNH CÔNG ===== */
  function openSuccessModal(item) {
    document.getElementById('modalCode').textContent = item.code;
    document.getElementById('modalSummary').innerHTML = `
      <p><span>Bệnh nhân</span><strong>${escapeHTML(item.fullName)}</strong></p>
      <p><span>Số điện thoại</span><strong>${escapeHTML(item.phone)}</strong></p>
      <p><span>Chuyên khoa</span><strong>Khoa ${escapeHTML(item.department)}</strong></p>
      <p><span>Thời gian khám</span><strong>${formatDateVN(item.date)} - ${escapeHTML(item.timeSlot)}</strong></p>
      <p><span>Trạng thái</span><strong>${escapeHTML(item.status)}</strong></p>
    `;
    successModal.classList.add('open');
  }

  document.getElementById('btnCloseSuccessModal').addEventListener('click', () => {
    successModal.classList.remove('open');
  });

  document.getElementById('btnGoAdmin').addEventListener('click', () => {
    successModal.classList.remove('open');
    searchInput.value = '';
    statusFilter.value = 'ALL';
    switchView('admin');
  });

  document.getElementById('btnCopyCode').addEventListener('click', () => {
    if (!lastCreatedCode) return;
    navigator.clipboard?.writeText(lastCreatedCode)
      .then(() => showToast(`Đã sao chép mã ${lastCreatedCode}`))
      .catch(() => showToast(`Mã lịch hẹn của bạn: ${lastCreatedCode}`));
  });

  successModal.addEventListener('click', (e) => {
    if (e.target === successModal) successModal.classList.remove('open');
  });

  /* ===== MODAL CHI TIẾT ===== */
  function openDetailModal(code) {
    const item = getAppointments().find((a) => a.code === code);
    if (!item) return;

    document.getElementById('detailModalBody').innerHTML = `
      <p><span>Mã lịch hẹn</span><strong>${escapeHTML(item.code)}</strong></p>
      <p><span>Họ tên</span><strong>${escapeHTML(item.fullName)}</strong></p>
      <p><span>Số điện thoại</span><strong>${escapeHTML(item.phone)}</strong></p>
      <p><span>Email</span><strong>${escapeHTML(item.email)}</strong></p>
      <p><span>Khoa khám</span><strong>Khoa ${escapeHTML(item.department)}</strong></p>
      <p><span>Ngày giờ khám</span><strong>${formatDateVN(item.date)} | ${escapeHTML(item.timeSlot)}</strong></p>
      <p><span>Trạng thái</span><strong>${escapeHTML(item.status)}</strong></p>
      <p style="flex-direction: column; gap: 0.35rem;">
        <span>Triệu chứng bệnh</span>
        <strong style="text-align: left; font-weight: 500;">${escapeHTML(item.symptoms)}</strong>
      </p>
    `;
    detailModal.classList.add('open');
  }

  document.getElementById('btnCloseDetailModal').addEventListener('click', () => {
    detailModal.classList.remove('open');
  });

  detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) detailModal.classList.remove('open');
  });

  /* ===== BẢNG TRA CỨU & QUẢN LÝ ===== */
  function getStatusBadgeClass(status) {
    if (status === 'Đã xác nhận') return 'badge-confirmed';
    if (status === 'Đã hủy') return 'badge-cancelled';
    return 'badge-pending';
  }

  function updateStatus(code, newStatus) {
    const list = getAppointments();
    const index = list.findIndex((item) => item.code === code);
    if (index === -1) return;

    list[index].status = newStatus;
    saveAppointments(list);
    renderTable();
    updateDashboardStats();
    showToast(`Đã cập nhật lịch hẹn ${code} sang "${newStatus}".`);
  }

  function renderTable() {
    const keyword = searchInput.value.trim().toLowerCase();
    const filterStatus = statusFilter.value;

    let list = getAppointments();

    // Tìm kiếm theo Mã lịch hẹn hoặc Số điện thoại
    if (keyword) {
      list = list.filter(
        (item) =>
          item.code.toLowerCase().includes(keyword) ||
          item.phone.toLowerCase().includes(keyword)
      );
    }

    // Lọc theo trạng thái
    if (filterStatus !== 'ALL') {
      list = list.filter((item) => item.status === filterStatus);
    }

    // Sắp xếp theo Ngày khám (Tăng dần / Giảm dần)
    list.sort((a, b) => {
      const compareDate = a.date.localeCompare(b.date);
      if (compareDate !== 0) {
        return sortOrder === 'asc' ? compareDate : -compareDate;
      }
      // Cùng ngày: Sáng trước Chiều
      const shiftA = a.timeSlot.startsWith('Sáng') ? 0 : 1;
      const shiftB = b.timeSlot.startsWith('Sáng') ? 0 : 1;
      return sortOrder === 'asc' ? shiftA - shiftB : shiftB - shiftA;
    });

    if (list.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">
            Không tìm thấy lịch hẹn nào phù hợp với điều kiện tra cứu.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = list
      .map((item) => {
        const isConfirmed = item.status === 'Đã xác nhận';
        const isCancelled = item.status === 'Đã hủy';

        return `
          <tr>
            <td><span class="code-tag">${escapeHTML(item.code)}</span></td>
            <td><strong>${escapeHTML(item.fullName)}</strong></td>
            <td>${escapeHTML(item.phone)}</td>
            <td>Khoa ${escapeHTML(item.department)}</td>
            <td>
              <div><strong>${formatDateVN(item.date)}</strong></div>
              <div style="font-size: 0.82rem; color: var(--text-muted);">${escapeHTML(item.timeSlot)}</div>
            </td>
            <td>
              <span class="badge ${getStatusBadgeClass(item.status)}">
                ${escapeHTML(item.status)}
              </span>
            </td>
            <td>
              <div class="action-btns">
                <button
                  type="button"
                  class="btn btn-success btn-sm"
                  data-action="confirm"
                  data-code="${escapeHTML(item.code)}"
                  ${isConfirmed ? 'disabled' : ''}
                >
                  Xác nhận
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="cancel"
                  data-code="${escapeHTML(item.code)}"
                  ${isCancelled ? 'disabled' : ''}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  data-action="detail"
                  data-code="${escapeHTML(item.code)}"
                >
                  Xem
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // Event delegation cho các nút thao tác trong bảng
  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const { action, code } = btn.dataset;
    if (action === 'confirm') updateStatus(code, 'Đã xác nhận');
    if (action === 'cancel') updateStatus(code, 'Đã hủy');
    if (action === 'detail') openDetailModal(code);
  });

  searchInput.addEventListener('input', renderTable);
  statusFilter.addEventListener('change', renderTable);

  sortDateBtn.addEventListener('click', () => {
    sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    sortDateBtn.textContent =
      sortOrder === 'asc'
        ? 'Sắp xếp ngày khám: Tăng dần ↑'
        : 'Sắp xếp ngày khám: Giảm dần ↓';
    renderTable();
  });

  /* ===== KHỞI TẠO BAN ĐẦU ===== */
  appointmentDateInput.min = getTodayISO();
  updateDashboardStats();
  renderTable();
})();
