# VAS Carousel Generator (MacAppsToday Style)

Bộ công cụ tự động hóa thiết kế ảnh **Carousel tiếp thị mạng xã hội chuẩn tỷ lệ vàng 4:5 (1000 × 1250px)** theo phong cách **`macappstoday.com`**, phục vụ tối đa cho các bài đăng trên **Threads, Instagram và Facebook**.

---

## 🎨 Điểm Nhận Diện Thiết Kế (Aesthetic Signature)

1. **Nền Kẻ Ô Grid Ấm Áp:**
   - Màu nền kem tự nhiên: `#f8f6f0`.
   - Lưới grid ô vuông mờ: `38px × 38px` với đường kẻ `rgba(0, 0, 0, 0.04)`.
2. **Huy Hiệu Nhận Diện (Brand Badge):**
   - Vòng tròn đen góc trên bên trái chứa ký hiệu Terminal `>_` màu trắng.
   - Tên miền chính thức: `vie-agentic-skills.vercel.app`.
   - Thẻ đếm số trang (`1/7`, `2/7`...) dạng viên thuốc (Pill Badge) ở góc phải.
3. **Thẻ Biểu Tượng Squircle Phân Tầng:**
   - Khung thẻ ngoài màu trắng: Bo góc `34px`, đổ bóng mềm 2 tầng (`0 18px 38px -6px rgba(0,0,0,0.12)`).
   - Biểu tượng bên trong: Bo góc `26px`, chuyển sắc Gradient rực rỡ kèm viền sáng siêu thực.
4. **Mockup Thiết Bị Phần Cứng Chuẩn Apple:**
   - **MacBook Pro:** Khung viền titan tối màu, cụm camera tai thỏ (Notch) ở đỉnh, màn hình hiển thị code/giao diện sắc nét, chân đế nhôm Aluminum màu bạc bên dưới kèm rãnh mở máy.
   - **iPhone Pro:** Màn hình viền mỏng bo góc Squircle, cụm đảo Dynamic Island và thanh gạt đáy Home Indicator.
5. **Nội Dung Tiếp Thị Trực Diện:**
   - Tiêu đề lợi ích cỡ lớn (32px, Font Black 900).
   - Đoạn mô tả 2 dòng súc tích giải thích giá trị thực chiến.
   - Dòng lệnh CLI cài đặt ở chân trang (`./vas install <skill>`).

---

## 🚀 Cách Sử Dụng Nhanh

### 1. Yêu Cầu Môi Trường
- Python 3.8+
- Đã cài đặt **Google Chrome** hoặc **Chromium** (script tự động dò tìm vị trí Chrome trên macOS, Linux và Windows).

### 2. Lệnh Tạo Toàn Bộ Ảnh
```bash
# Tạo toàn bộ các preset đã cấu hình
python3 tools/carousel-generator/generate_carousel.py --preset all

# Hoặc chỉ tạo riêng bộ DevOps
python3 tools/carousel-generator/generate_carousel.py --preset devops

# Hoặc chỉ tạo riêng bộ AI/ML
python3 tools/carousel-generator/generate_carousel.py --preset aiml
```

---

## 📁 Cấu Trúc Thư Mục

```text
tools/carousel-generator/
├── generate_carousel.py   # Script Python chính kết xuất ảnh qua Chrome Headless
├── README.md              # Tài liệu hướng dẫn sử dụng và nguyên lý thiết kế
├── templates/             # Các tệp HTML/CSS mẫu cho từng kiểu slide
└── presets/               # Cấu hình JSON cho các bộ chủ đề (Top Skills, DevOps, AI/ML)
```

---

## 🤖 Prompt Mẫu Để Ra Lệnh Cho AI Tạo Bộ Ảnh Mới

Khi bạn muốn tạo một bộ ảnh carousel mới cho bất kỳ kỹ năng nào trong VAS, chỉ cần gửi prompt sau cho Cursor, Claude Code hoặc Devin:

> *"Dùng bộ công cụ `tools/carousel-generator/generate_carousel.py` tạo bộ ảnh Carousel 4 slide theo phong cách MacAppsToday (tỷ lệ 4:5 - 1000x1250px) cho chủ đề [Tên chủ đề]. Slide 1 là bìa tổng quan, các slide tiếp theo là Mockup MacBook Pro hiển thị code/tính năng và dòng lệnh cài đặt ở góc dưới!"*
