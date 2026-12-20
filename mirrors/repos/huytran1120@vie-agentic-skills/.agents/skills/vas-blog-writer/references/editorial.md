# Nghiên cứu và biên tập

## Trước khi viết

- Xác nhận owner/repo chính thức, branch mặc định, commit hoặc release đã đọc. Đọc README, giấy phép, cấu hình phụ thuộc, entrypoint, ví dụ, kiến trúc và giới hạn. Lập ghi chú bằng chứng tạm ngoài repo, gắn từng tuyên bố quan trọng với file hoặc URL. Nếu nguồn chính không truy cập được, nói rõ và xin nguồn thay thế. Thiếu LICENSE không đồng nghĩa được tự do tái sử dụng.
- Tìm trên Google theo cả tiếng Việt và tiếng Anh khi truy cập được. So sánh 3–5 kết quả có liên quan theo mục đích tìm kiếm, câu hỏi và phần còn thiếu. Nếu chỉ có tìm kiếm web khác, ghi đúng nguồn. Ưu tiên truy vấn, impression, CTR và trang đích thực tế từ Search Console khi có quyền. Không tự đặt số liệu volume, độ khó, traffic, sao, tốc độ hay thứ hạng.
- Đọc docs/blog/index.html, tìm tên repo, chủ đề và từ đồng nghĩa trong docs/blog. Đối chiếu tiêu đề, nội dung và canonical của các bài gần nhất. Chọn một nhu cầu riêng, một từ khóa chính và 3–5 cụm liên quan cho mỗi ngôn ngữ, 3–5 câu hỏi thật. Không tạo thêm URL chỉ vì đổi từ khóa.
- Dùng ./vas search và ./vas show, đối chiếu skills_index.json và SKILL.md thật. Kiểm tra docs/packs.json và ./vas packs --lang vi nếu dùng bộ cài. Không ngụ ý cài skill là cài luôn công cụ bên thứ ba.

## Viết cho người đang làm việc

Mở bằng lỗi, nhu cầu hoặc quyết định cụ thể và trả lời ngay trong 2–3 câu. Trình bày đủ ở cả hai ngôn ngữ.

1. Vấn đề và tình huống đầu vào. Giải thích luồng dữ liệu từ đầu vào qua các thành phần chính tới kết quả.
2. Điều kiện chạy, phiên bản và lệnh chính thức có căn cứ. Đưa một ví dụ đầu vào và đầu ra. Phân biệt kết quả đã chạy với minh họa hoặc kết quả dự kiến. Không nhận đã thử nếu chỉ đọc mã.
3. Hướng dẫn từ thư mục VAS với lệnh thật như `./vas install frontend-design --target codex --mode link` khi đúng chủ đề, hoặc `./vas install --pack frontend-ui --target codex --mode link`. Thay ID theo bài. Có ít nhất một prompt dùng ngay gồm dữ liệu đầu vào, nhiệm vụ, ràng buộc, kết quả cần giao và cách tự kiểm tra.
4. Khi nên dùng hoặc chọn phương án khác, chi phí, prerequisites, giới hạn kỹ thuật và lỗi thường gặp có bằng chứng. Thêm 3–5 câu hỏi thường gặp nếu hữu ích. Không kéo dài cho đủ chữ.
5. Viết tiếng Anh tự nhiên cho developer, có cùng độ sâu và dữ kiện với tiếng Việt. Dùng thuật ngữ chính xác, tránh nhồi từ khóa, dẫn nhập chung chung, lời quảng cáo và thành tích không có nguồn.

Chèn ít nhất ba đích nội bộ khác nhau trong nội dung mỗi ngôn ngữ. Chọn 1–3 bài cũ liên quan để thêm liên kết về bài mới trong cả VI và EN. Nếu không có bài phù hợp, ghi rõ thay vì đặt liên kết gượng ép. Dùng anchor mô tả nội dung. Không thay đổi datePublished bài cũ. Đồng bộ dateModified, byline và lastmod khi cập nhật nội dung.
