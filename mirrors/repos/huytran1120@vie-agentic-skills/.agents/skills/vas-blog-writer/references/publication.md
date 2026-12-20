# Xuất bản trong VAS

## Mẫu nguồn

Đọc tests/test_blog_pages.py và bài gần nhất đã qua test có guide-toc. Có thể lấy khung từ docs/blog/quan-ly-bo-nho-va-toi-uu-token-cho-tro-ly-ai-context-engineering/index.html. Kiểm tra lại mọi ràng buộc bên dưới vì bài cũ có thể có tiêu đề dài và tên ảnh riêng.

- Một file docs/blog/<slug>/index.html. Slug ASCII chữ thường, số và dấu gạch ngang. VI tĩnh với data-language="vi", EN với data-language="en" hidden. Một h1 chung chứa hai span. Giữ data-page-titles và data-page-descriptions là JSON hợp lệ, id duy nhất, nav.guide-toc với anchor chạy được trong từng ngôn ngữ. Bọc bảng trong div.guide-table-wrap.
- Mỗi bản có title tối đa 60 ký tự kể cả hậu tố, description 120–155. Canonical nguồn là https://vie-agentic-skills.vercel.app/blog/<slug>/. Đồng bộ og:url, og:type article, og:title, og:description, Twitter title/description, twitter:card summary_large_image, robots "index, follow, max-image-preview:large", hai link RSS theo thứ tự /feed.xml rồi /en/feed.xml.
- Một JSON-LD BlogPosting, url và mainEntityOfPage bằng canonical, headline, publisher.name, author Person Huy Tran với url https://vie-agentic-skills.vercel.app/blog/gioi-thieu-du-an-vas-va-tac-gia-huy-tran/. Dùng ngày máy hiện tại YYYY-MM-DD cho datePublished và dateModified bài mới. Hiển thị p.guide-byline có Huy Tran và time datetime dùng chung khớp dateModified.
- Giữ đúng một a[data-library-return] tới ../../#catalog và span[data-catalog-count="vi"]. Dùng mẫu <a data-catalog-skill="frontend-design" href="../../?lang=vi&amp;skill=frontend-design&amp;agent=codex">frontend-design</a>. Đổi ID, agent và lang đúng ngữ cảnh. Kiểm tra LINKED_SKILLS, gắn link cho tên skill trong văn xuôi. Trỏ bài cũ bằng ../slug/. Với /skill/, /hub/, /packs/ chỉ có khi build, kiểm tra đích thực, dùng URL tuyệt đối trên domain VAS đúng ngôn ngữ. Không tự đoán slug EN.
- Chính sách ngoài áp dụng cho a[href] từng trang build. Luôn cho phép GitHub VAS chính xác https://github.com/huytran1120/vie-agentic-skills. Mặc định thêm một link https://github.com/owner/repo với rel="noopener noreferrer" mỗi bản. Nếu chọn internal-only thì bỏ link nguồn và bỏ --repo khi audit. Không xóa schema.org hay metadata. Soát cả các link mới trong bài cũ.
- Tạo ảnh gốc có nội dung liên quan bằng công cụ tạo ảnh sẵn có hoặc tự dựng sơ đồ kỹ thuật bằng HTML/CSS và chụp headless. Không giả mạo screenshot, không sao chép tài sản chưa rõ giấy phép. Xuất JPEG 1200×675 dưới 300000 bytes tại docs/assets/blog/<slug>.jpg. Kiểm tra trực quan sau nén. Trên macOS có thể dùng sips -s format jpeg -s formatOptions 82 input.png --out output.jpg với ảnh đầu vào đã đúng kích thước, giảm quality nếu cần.
- Trong article.guide-prose, trước h2 đầu tiên, dùng figure.guide-cover chung, một img src="../../assets/blog/<slug>.jpg" alt có nghĩa, width="1200" height="675" loading="eager" decoding="async" fetchpriority="high". Dùng cùng URL tuyệt đối cho og:image, twitter:image, schema.image. Đặt og:image:width và height.
- Thêm thẻ bài song ngữ vào docs/blog/index.html đúng hai link theo mẫu. Cập nhật docs/sitemap.xml có lastmod, thêm slug vào SLUGS trong tests/test_blog_pages.py. Xem tests/test_pages_build.py, đồng bộ assertion chính xác expected_articles với danh sách đã đăng ký. Giữ các ngưỡng tối thiểu vi_pages và en_pages, không nới test. Không sửa tay docs/en, feed, _site hoặc GitHub Pages.

## Kiểm tra và commit

Làm từ gốc repo. Dùng Python chuẩn, Node và Chrome/Chromium sẵn có. Không cài gói để bỏ qua kiểm thử.

1. Chạy python3 scripts/check_publication.py --write. Kiểm tra diff README.md và AGENTS.md. Xem lại bài, cover, liên kết cũ, danh sách file. Stage đích danh file của bài trước test, không git add toàn kho. Nếu index có thay đổi khác ở file tách biệt, dùng git commit --only với danh sách đường dẫn đã kiểm tra và chỉ chứa thay đổi của bài, không đưa thay đổi khác vào commit. Nếu cùng một file có phần sửa không liên quan, stage theo hunk. Không commit drafts, output, cache hoặc ghi chú nghiên cứu.
2. Chạy tuần tự, dừng khi lỗi. Đặt slug và repo thành giá trị thực trước khi chạy. Thử lại từ đầu sau sửa đổi và stage lại.

```sh
git diff --cached --check &&
python3 scripts/check_publication.py &&
PYTHONPATH=tests python3 -m unittest tests/test_blog_pages.py tests/test_pages_build.py tests/test_publication_assets.py &&
NO_PROXY=127.0.0.1,localhost python3 scripts/verify_vercel_ui.py &&
python3 -B .agents/skills/vas-blog-writer/scripts/check_article.py "$slug" --repo "$repo"
```

3. Xem bản build bằng HTTP local, kiểm tra bố cục 320px và desktop, VI/EN, sáng/tối, bàn phím, mục lục, ảnh, CTA, link quay lại và link từ bài cũ. Kiểm tra nội dung hiển thị đúng ngôn ngữ, lastmod, feed, không còn dữ kiện bài mẫu. Báo tổng byte từ log build. Không tăng ngân sách.
4. Xem git diff --cached và git status. Chỉ commit khi tất cả kiểm tra đạt. Lưu base trước commit, dùng danh tính Git chủ repo và không thêm bot.

```sh
base=$(git rev-parse HEAD) &&
git -c user.name=huytran1120 commit -m "feat(blog): publish bilingual guide for $slug" &&
python3 scripts/check_publication.py --base "$base" &&
git log -1 --format='%h %s' --stat
```

Nếu kiểm tra sau commit lỗi, báo rõ commit chưa đạt, không push. Không sửa lịch sử người dùng. Mặc định kết thúc tại đây.

## Khi người dùng yêu cầu phát hành

Kiểm tra origin/main, phạm vi commit và quyền push trước khi push thông thường qua tích hợp GitHub. Không force push. Xác minh Vercel production READY đúng SHA và alias, HTTP 200 cho cả hai URL và ảnh, canonical, hreflang, robots, JSON-LD, sitemap, hai feed, catalog, blog, runbook và manifest cài đặt. Nếu thiếu quyền hay timeout, báo phần chưa xác minh. Chỉ gửi indexing khi được yêu cầu. Ghi rõ kết quả riêng từng URL. Khi có GSC, đề xuất so sánh clicks, impressions, CTR và truy vấn theo trang, ngôn ngữ sau 7 và 28 ngày. Không tự đặt lịch.
