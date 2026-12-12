# 231A010577_LeMinhThuan_bt45
# ClinicCare - Hệ thống Quản lý Đặt lịch Khám bệnh & Tra cứu (Mã đề EG01)

Ứng dụng web đơn trang (SPA) phục vụ bệnh nhân đặt lịch khám bệnh trực tuyến và bác sĩ/quản trị viên tra cứu, cập nhật trạng thái lịch hẹn bằng `localStorage`.

## Công nghệ sử dụng
- **HTML5** (Semantic HTML)
- **CSS3** (Flexbox, CSS Grid, Responsive Mobile/Tablet/Desktop, Google Fonts Inter)
- **JavaScript ES6+** (DOM Manipulation, Regex Validation, LocalStorage)
- **Hosting:** GitHub Pages / Netlify

## Cấu trúc thư mục
```text
├── css/
│   └── style.css            # Giao diện, Flexbox/Grid và Responsive
├── images/
│   └── clinic-banner.webp   # Hình ảnh đã được tối ưu dung lượng bằng TinyPNG/Squoosh
├── js/
│   └── script.js            # Xử lý SPA, Validation, sinh mã, LocalStorage, lọc & sắp xếp
├── README.md                # Tài liệu mô tả dự án
└── index.html               # 3 giao diện chính (Trang chủ, Đặt lịch, Tra cứu & Quản lý)
