# Harness² cho vas-blog-writer

Thử nghiệm độc lập với bản build Vercel. Dùng [Google Harness²](https://github.com/google-research/harness2) để chọn checklist kiểm tra HTML sau build. Xem [nghiên cứu](https://arxiv.org/abs/2610.14224) để hiểu cách chuyển kinh nghiệm giữa các nhiệm vụ.

## Kế hoạch và cách đo

1. Chạy riêng hàm audit của check_article.py trên bản sao tạm của từng cặp VI/EN. Mỗi ca lỗi thay đúng một chi tiết ở một ngôn ngữ. Lưu kết quả để các ứng viên dùng chung dữ liệu.
2. Chạy bộ lập lịch Harness² với k=2 ở hai chế độ agg và seq trên Popost rồi OpenTV. Mỗi chế độ có thư viện riêng. Bộ đề xuất xác định chọn trong ba câu viết sẵn. Trình mô phỏng nhận diện từng câu trong bản sao SKILL.md và bật kiểm tra tương ứng cho lang, liên kết # và alt ảnh bìa.
3. Sau khi chọn xong mới chấm C++ 3D Styles, Explainer Video và NB3 Pixel Character Craft. Mỗi bài có một cặp sạch và 10 cặp lỗi. Canonical là đối chứng đã có trong checker. Trong phần so sánh Harness², chỉ các bài giữ lại mới có ca thiếu og:title.

## Chạy lại từ thư mục gốc VAS

Cần Git, Python 3.12 hoặc 3.13 và một bản sao mã nguồn Google. Chỉ bước lấy mã lần đầu cần mạng. Có thể dùng lại thư mục upstream đúng commit. Không cần cài gói Python hay cấu hình model.

```sh
LAB=$(mktemp -d)
git clone --no-checkout https://github.com/google-research/harness2.git "$LAB/up"
git -C "$LAB/up" checkout --detach 6868817518876de8fd170c6a8354daca273b6191
python3 scripts/build_pages.py
python3.12 -IB tools/blog_lab/run.py --upstream "$LAB/up" --output "$LAB/run"
VAS_LAB_REPORT="$LAB/run/report.json" python3 -B -m unittest discover -s tools/blog_lab
cat "$LAB/run/candidate.diff"
```

Mỗi lần chạy cần đường dẫn đầu ra mới ngoài repo. Runner xóa biến môi trường và chặn kết nối socket cùng tiến trình con thông dụng bằng audit hook khi chạy engine. Đây chỉ là biện pháp phòng ngừa trong Python. Chỉ dùng kho mã tin cậy.

## Kiểm tra tích hợp trên 30 bài

Sau khi chọn checklist, runner gọi trực tiếp check_preview của skill trên 5 bài trên và 25 bài cố định trong archive.txt. Mỗi bản VI/EN có một ca sạch và tám ca độc lập gồm sai lang, alt rỗng, liên kết nội trang mất đích và lần lượt bỏ từng thuộc tính og:title, og:description, og:type, og:url, og:image. URL ảnh trong HTML có thể có query phiên bản do build sinh ra. Test đơn vị kiểm tra thêm nội dung sai và thẻ lặp.

[results.json](results.json) ghi nhận 60/60 trang gốc được chấp nhận và 480/480 lỗi giả lập được phát hiện. Đây là phép đo riêng trên cùng 5 bài và 25 bài lưu trữ. Các bài cũ dùng nhiều định dạng ảnh và bố cục khác nhau nên không được tính là đã qua toàn bộ audit dành cho bài mới.

Trong phần Harness², checker tích hợp đã chấm đúng 33/33 ca trên ba bài giữ lại, so với 9/33 trước tích hợp ở commit f2b684fc. Cả hai chế độ không có cải thiện thêm. Khi hòa điểm, giữ bản gốc và để candidate.diff rỗng. Không tự sửa skill. Các số liệu này chỉ đánh giá lỗi HTML giả lập, chưa đo chất lượng viết hay thứ hạng tìm kiếm.

Test mặc định đọc results.json. Dùng VAS_LAB_REPORT như trên để xác minh báo cáo mới và xem từng slug lỗi trước khi thay mốc.
