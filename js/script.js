'use strict';

    // Storage Key
    const STORAGE_KEY = 'cliniccare_appointments';

    // DOM Elements
    const bookingForm = document.getElementById('bookingForm');
    const dateInput = document.getElementById('date');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const sortDate = document.getElementById('sortDate');
    const tableBody = document.getElementById('appointmentsTableBody');
    const menuToggle = document.getElementById('menuToggle');
    const navMobile = document.getElementById('navMobile');

    let latestCreatedCode = '';

    /* ========================================================================
       1. UTILITY FUNCTIONS
       ======================================================================== */

    /**
     * Get today's date in YYYY-MM-DD format (local timezone)
     */
    function getTodayISO() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    /**
     * Format YYYY-MM-DD to DD/MM/YYYY for display
     */
    function formatDateVN(isoDate) {
      if (!isoDate) return '';
      const [y, m, d] = isoDate.split('-');
      return `${d}/${m}/${y}`;
    }

    /**
     * Generate Appointment ID: CC-[4 random digits]-[DDMMYYYY]
     */
    function generateAppointmentId(isoDate) {
      const random4 = Math.floor(1000 + Math.random() * 9000);
      const [y, m, d] = isoDate.split('-');
      return `CC-${random4}-${d}${m}${y}`;
    }

    /**
     * Escape HTML to prevent XSS when rendering user input
     */
    function escapeHTML(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    /**
     * Show Toast notification
     */
    function showToast(message, type = 'success') {
      const container = document.getElementById('toastContainer');
      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <span>${escapeHTML(message)}</span>
      `;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        toast.style.transition = 'all 0.25s ease';
        setTimeout(() => toast.remove(), 250);
      }, 3000);
    }

    /* ========================================================================
       2. LOCALSTORAGE DATA MANAGEMENT
       ======================================================================== */

    function getAppointments() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (err) {
        console.error('Lỗi đọc localStorage:', err);
        return [];
      }
    }

    function saveAppointments(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch (err) {
        console.error('Lỗi lưu localStorage:', err);
      }
    }

    /**
     * Seed 3 realistic sample appointments if localStorage is empty
     */
    function seedInitialData() {
      const existing = getAppointments();
      if (existing.length > 0) return;

      const today = new Date();
      const addDays = (days) => {
        const d = new Date(today);
        d.setDate(d.getDate() + days);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };

      const d1 = addDays(1);
      const d2 = addDays(3);
      const d3 = addDays(2);

      const samples = [
        {
          id: generateAppointmentId(d1),
          fullName: 'Nguyễn Minh Quân',
          phone: '0912345678',
          email: 'minhquan.nguyen@gmail.com',
          department: 'Nội',
          date: d1,
          timeSlot: 'Sáng: 08:00 - 11:30',
          symptoms: 'Đau đầu nhẹ, mệt mỏi kéo dài 3 ngày, muốn kiểm tra huyết áp và tổng quát.',
          status: 'Chờ xác nhận',
          createdAt: new Date().toISOString()
        },
        {
          id: generateAppointmentId(d2),
          fullName: 'Trần Thị Mai Anh',
          phone: '0987654321',
          email: 'maianh.tran@gmail.com',
          department: 'Răng Hàm Mặt',
          date: d2,
          timeSlot: 'Chiều: 13:30 - 17:00',
          symptoms: 'Ê buốt răng hàm dưới bên phải khi uống nước lạnh, cần kiểm tra sâu răng.',
          status: 'Đã xác nhận',
          createdAt: new Date().toISOString()
        },
        {
          id: generateAppointmentId(d3),
          fullName: 'Lê Hoàng Bảo Nam',
          phone: '0903456789',
          email: 'baonam.le@gmail.com',
          department: 'Nhi',
          date: d3,
          timeSlot: 'Sáng: 08:00 - 11:30',
          symptoms: 'Bé 5 tuổi ho có đờm nhẹ vào ban đêm, không sốt, ăn uống bình thường.',
          status: 'Chờ xác nhận',
          createdAt: new Date().toISOString()
        }
      ];

      saveAppointments(samples);
    }

    /* ========================================================================
       3. SPA NAVIGATION & HOME STATS
       ======================================================================== */

    function switchView(viewName) {
      // Hide all views
      document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
      const target = document.getElementById(`view-${viewName}`);
      if (target) target.classList.add('active');

      // Update active nav buttons (both desktop and mobile)
      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === viewName);
      });

      // Close mobile menu if open
      navMobile.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');

      // Refresh data when entering Home or Manage
      if (viewName === 'home') {
        updateHomeStats();
      } else if (viewName === 'manage') {
        renderAppointmentsTable();
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function bookDepartment(deptName) {
      switchView('booking');
      const deptSelect = document.getElementById('department');
      deptSelect.value = deptName;
      clearFieldError('department');
    }

    function updateHomeStats() {
      const list = getAppointments();
      const total = list.length;
      const pending = list.filter(a => a.status === 'Chờ xác nhận').length;
      const confirmed = list.filter(a => a.status === 'Đã xác nhận').length;

      document.getElementById('stat-total').textContent = total;
      document.getElementById('stat-pending').textContent = pending;
      document.getElementById('stat-confirmed').textContent = confirmed;
    }

    // Mobile Menu Toggle
    menuToggle.addEventListener('click', () => {
      const isOpen = navMobile.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    /* ========================================================================
       4. BOOKING FORM VALIDATION & SUBMISSION
       ======================================================================== */

    function showFieldError(fieldId, message) {
      const errEl = document.getElementById(`err-${fieldId}`);
      const inputEl = document.getElementById(fieldId);
      if (errEl) {
        errEl.textContent = message;
        errEl.classList.add('visible');
      }
      if (inputEl) {
        inputEl.classList.add('is-invalid');
      }
    }

    function clearFieldError(fieldId) {
      const errEl = document.getElementById(`err-${fieldId}`);
      const inputEl = document.getElementById(fieldId);
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.remove('visible');
      }
      if (inputEl) {
        inputEl.classList.remove('is-invalid');
      }
    }

    function clearFormErrors() {
      ['fullName', 'phone', 'email', 'department', 'date', 'timeSlot', 'symptoms'].forEach(clearFieldError);
    }

    function validateBookingForm() {
      clearFormErrors();
      let isValid = true;

      const fullName = document.getElementById('fullName').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const email = document.getElementById('email').value.trim();
      const department = document.getElementById('department').value;
      const date = document.getElementById('date').value;
      const timeSlotEl = document.querySelector('input[name="timeSlot"]:checked');
      const symptoms = document.getElementById('symptoms').value.trim();

      // 1. Họ tên
      if (!fullName) {
        showFieldError('fullName', 'Vui lòng nhập họ tên bệnh nhân.');
        isValid = false;
      } else if (fullName.length < 2) {
        showFieldError('fullName', 'Họ tên phải có ít nhất 2 ký tự.');
        isValid = false;
      }

      // 2. Số điện thoại (Regex VN: 10 chữ số bắt đầu bằng 0)
      const vnPhoneRegex = /^0\d{9}$/;
      if (!phone) {
        showFieldError('phone', 'Vui lòng nhập số điện thoại.');
        isValid = false;
      } else if (!vnPhoneRegex.test(phone)) {
        showFieldError('phone', 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.');
        isValid = false;
      }

      // 3. Email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) {
        showFieldError('email', 'Vui lòng nhập địa chỉ email.');
        isValid = false;
      } else if (!emailRegex.test(email)) {
        showFieldError('email', 'Địa chỉ email không đúng định dạng.');
        isValid = false;
      }

      // 4. Khoa khám
      if (!department) {
        showFieldError('department', 'Vui lòng chọn chuyên khoa khám.');
        isValid = false;
      }

      // 5. Ngày khám (không được chọn ngày trong quá khứ)
      const todayISO = getTodayISO();
      if (!date) {
        showFieldError('date', 'Vui lòng chọn ngày khám.');
        isValid = false;
      } else if (date < todayISO) {
        showFieldError('date', 'Không được chọn ngày khám trong quá khứ.');
        isValid = false;
      }

      // 6. Khung giờ khám
      if (!timeSlotEl) {
        showFieldError('timeSlot', 'Vui lòng chọn khung giờ khám (Sáng hoặc Chiều).');
        isValid = false;
      }

      // 7. Triệu chứng bệnh
      if (!symptoms) {
        showFieldError('symptoms', 'Vui lòng mô tả triệu chứng bệnh.');
        isValid = false;
      }

      return isValid;
    }

    // Real-time clear error on input
    ['fullName', 'phone', 'email', 'department', 'date', 'symptoms'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => clearFieldError(id));
        el.addEventListener('change', () => clearFieldError(id));
      }
    });

    document.querySelectorAll('input[name="timeSlot"]').forEach(radio => {
      radio.addEventListener('change', () => clearFieldError('timeSlot'));
    });

    // Form Submit Handler
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateBookingForm()) return;

      const dateVal = document.getElementById('date').value;
      const newAppointment = {
        id: generateAppointmentId(dateVal),
        fullName: document.getElementById('fullName').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        department: document.getElementById('department').value,
        date: dateVal,
        timeSlot: document.querySelector('input[name="timeSlot"]:checked').value,
        symptoms: document.getElementById('symptoms').value.trim(),
        status: 'Chờ xác nhận',
        createdAt: new Date().toISOString()
      };

      const list = getAppointments();
      list.unshift(newAppointment);
      saveAppointments(list);

      // Update UI & Show Success Modal
      latestCreatedCode = newAppointment.id;
      document.getElementById('modalBookingCode').textContent = newAppointment.id;
      openModal('successModal');

      bookingForm.reset();
      dateInput.min = getTodayISO();
      updateHomeStats();
    });

    /* ========================================================================
       5. MANAGE & SEARCH PORTAL (TABLE, FILTER, SORT, STATUS UPDATE)
       ======================================================================== */

    function getStatusBadgeClass(status) {
      if (status === 'Đã xác nhận') return 'status-confirmed';
      if (status === 'Đã hủy') return 'status-cancelled';
      return 'status-pending';
    }

    function renderAppointmentsTable() {
      const all = getAppointments();
      const query = searchInput.value.trim().toLowerCase();
      const statusVal = statusFilter.value;
      const sortOrder = sortDate.value;

      // Filter by search query (Phone or Appointment ID) and Status
      let filtered = all.filter(item => {
        const matchesQuery = !query ||
          item.phone.toLowerCase().includes(query) ||
          item.id.toLowerCase().includes(query);
        const matchesStatus = statusVal === 'all' || item.status === statusVal;
        return matchesQuery && matchesStatus;
      });

      // Sort by Appointment Date
      filtered.sort((a, b) => {
        if (sortOrder === 'asc') {
          return a.date.localeCompare(b.date);
        } else {
          return b.date.localeCompare(a.date);
        }
      });

      if (filtered.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="7">
              <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <p><strong>Không tìm thấy lịch hẹn nào phù hợp.</strong></p>
                <p style="font-size: 0.85rem; margin-top: 4px;">Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = filtered.map(item => `
        <tr>
          <td><span class="code-badge">${escapeHTML(item.id)}</span></td>
          <td>
            <div class="patient-name">${escapeHTML(item.fullName)}</div>
            <div class="patient-sub">${escapeHTML(item.email)}</div>
          </td>
          <td><strong>${escapeHTML(item.phone)}</strong></td>
          <td>Khoa ${escapeHTML(item.department)}</td>
          <td>
            <div style="font-weight: 600;">${formatDateVN(item.date)}</div>
            <div class="patient-sub">${escapeHTML(item.timeSlot)}</div>
          </td>
          <td>
            <span class="status-badge ${getStatusBadgeClass(item.status)}">
              ${escapeHTML(item.status)}
            </span>
          </td>
          <td>
            <div class="action-cell">
              <select class="status-select" aria-label="Đổi trạng thái cho ${escapeHTML(item.id)}" onchange="updateStatus('${escapeHTML(item.id)}', this.value)">
                <option value="Chờ xác nhận" ${item.status === 'Chờ xác nhận' ? 'selected' : ''}>Chờ xác nhận</option>
                <option value="Đã xác nhận" ${item.status === 'Đã xác nhận' ? 'selected' : ''}>Đã xác nhận</option>
                <option value="Đã hủy" ${item.status === 'Đã hủy' ? 'selected' : ''}>Đã hủy</option>
              </select>
              <button type="button" class="btn-icon-view" onclick="viewAppointmentDetail('${escapeHTML(item.id)}')">
                Chi tiết
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    function updateStatus(appointmentId, newStatus) {
      const list = getAppointments();
      const index = list.findIndex(item => item.id === appointmentId);
      if (index === -1) return;

      list[index].status = newStatus;
      saveAppointments(list);
      renderAppointmentsTable();
      updateHomeStats();
      showToast(`Đã cập nhật lịch hẹn ${appointmentId} sang "${newStatus}"`, 'success');
    }

    function viewAppointmentDetail(appointmentId) {
      const item = getAppointments().find(a => a.id === appointmentId);
      if (!item) return;

      const content = document.getElementById('detailModalContent');
      content.innerHTML = `
        <div class="detail-row">
          <span class="detail-label">Mã lịch hẹn</span>
          <span class="detail-val" style="color: var(--primary-dark);">${escapeHTML(item.id)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Họ tên bệnh nhân</span>
          <span class="detail-val">${escapeHTML(item.fullName)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Số điện thoại</span>
          <span class="detail-val">${escapeHTML(item.phone)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Email</span>
          <span class="detail-val">${escapeHTML(item.email)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Chuyên khoa</span>
          <span class="detail-val">Khoa ${escapeHTML(item.department)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Ngày giờ khám</span>
          <span class="detail-val">${formatDateVN(item.date)} (${escapeHTML(item.timeSlot)})</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Trạng thái</span>
          <span class="detail-val"><span class="status-badge ${getStatusBadgeClass(item.status)}">${escapeHTML(item.status)}</span></span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Triệu chứng bệnh</span>
          <span class="detail-val">${escapeHTML(item.symptoms)}</span>
        </div>
      `;
      openModal('detailModal');
    }

    // Event listeners for toolbar
    searchInput.addEventListener('input', renderAppointmentsTable);
    statusFilter.addEventListener('change', renderAppointmentsTable);
    sortDate.addEventListener('change', renderAppointmentsTable);

    /* ========================================================================
       6. MODAL HELPERS & CLIPBOARD
       ======================================================================== */

    function openModal(id) {
      document.getElementById(id).classList.add('open');
    }

    function closeModal(id) {
      document.getElementById(id).classList.remove('open');
    }

    // Close modal when clicking outside
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('open');
        }
      });
    });

    function copyBookingCode() {
      if (!latestCreatedCode) return;
      const tempInput = document.createElement('input');
      tempInput.value = latestCreatedCode;
      document.body.appendChild(tempInput);
      tempInput.select();
      try {
        document.execCommand('copy');
        showToast(`Đã sao chép mã ${latestCreatedCode}`, 'info');
      } catch (err) {
        showToast('Không thể sao chép tự động, vui lòng sao chép thủ công.', 'info');
      }
      document.body.removeChild(tempInput);
    }

    function goToManageFromModal() {
      closeModal('successModal');
      searchInput.value = latestCreatedCode;
      statusFilter.value = 'all';
      switchView('manage');
    }

    /* ========================================================================
       7. INITIALIZATION
       ======================================================================== */
    document.addEventListener('DOMContentLoaded', () => {
      // Set minimum selectable date to today
      dateInput.min = getTodayISO();

      // Seed sample data if empty
      seedInitialData();

      // Initial render
      updateHomeStats();
      renderAppointmentsTable();
    });
