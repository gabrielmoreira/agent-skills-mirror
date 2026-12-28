# Vie Agentic Skill (VAS)

**Hệ sinh thái Agent Skill mở, chuẩn hóa `SKILL.md` và công cụ CLI Zero-NPX cho các trợ lý AI lập trình.**

VAS tập hợp **5.877 skill** thuộc **119 danh mục** — từ phát triển phần mềm, thiết kế UI/UX, kiểm thử web, bảo mật, DevOps, AI/ML đến sản xuất video (Remotion, Manim, FFmpeg) và đồ họa 3D (Blender, Three.js). Mỗi skill được đóng gói theo chuẩn mở [`agentskills.io`](https://agentskills.io/) gồm tệp `SKILL.md` (runbook quy trình, điều kiện đầu vào, bước thực hiện, kiểm chứng kết quả) kèm `scripts/`, `examples/` và `references/` khi cần.

[![CI Tests & Catalog Verification](https://github.com/huytran1120/vie-agentic-skills/actions/workflows/test.yml/badge.svg)](https://github.com/huytran1120/vie-agentic-skills/actions/workflows/test.yml)
[![Website](https://img.shields.io/badge/Website-vasbuilder.com-0f766e)](https://vasbuilder.com/?lang=vi)
[![Zero NPX](https://img.shields.io/badge/CLI-Python%203%20Zero--NPX-2563eb)](#cai-bang-cli)
[![License: MIT](https://img.shields.io/badge/Tooling%20License-MIT-slate)](LICENSE)

**[Mở thư viện VAS](https://vasbuilder.com/?lang=vi)** · [16 Trang chuyên đề](https://vasbuilder.com/hub/) · [Blog hướng dẫn (134 bài VI/EN)](https://vasbuilder.com/blog/) · [Giới thiệu & Tác giả](https://vasbuilder.com/blog/gioi-thieu-du-an-vas-va-tac-gia-huy-tran/) · [Danh mục đầy đủ](CATALOG.md) · [Đóng góp](CONTRIBUTING.md)

---

- [1. Tổng quan hệ sinh thái](#tong-quan)
- [2. 4 Trụ cột kiến trúc của VAS](#kien-truc)
- [3. Bắt đầu nhanh (Website & CLI)](#bat-dau)
- [4. Hỗ trợ đa Agent & Thư mục cài](#chon-agent)
- [5. Tìm skill theo công việc & Bộ sưu tập](#tim-skill)
- [6. Quy chuẩn kiểm định tự động](#kiem-dinh)
- [7. Xử lý sự cố](#cau-hoi)
- [8. Đóng góp & Phát triển](#dong-gop)
- [9. Tác giả, Nguồn gốc & Giấy phép](#nguon-va-giay-phep)

<a id="vietnamese"></a>
<a id="tong-quan"></a>
## 1. Tổng quan hệ sinh thái

Khi làm việc cùng nhiều AI coding agent như Google Antigravity, Claude Code, OpenAI Codex hay Cursor, khó khăn lớn nhất là kỹ năng hay bị phân mảnh rải rác, nặng context nếu nhồi toàn bộ vào system prompt và khó đảm bảo an toàn khi cài từ nguồn ngoài. **Vie Agentic Skill (VAS)** giải quyết bài toán này bằng một kho tri thức thống nhất, chạy thuần cục bộ và kiểm chứng minh bạch:

| Thành phần | Quy mô & Trạng thái | Đường dẫn |
| --- | --- | --- |
| **Kho kỹ năng chuẩn `SKILL.md`** | **5.877 skill** trên **119 danh mục** | [`skills/`](skills/) · [CATALOG.md](CATALOG.md) |
| **Website tìm kiếm & Copy Prompt** | Tìm tiếng Việt không dấu, hỗ trợ VI/EN, sáng/tối | [vie-agentic-skills.vercel.app](https://vasbuilder.com/?lang=vi) |
| **Trang chuyên đề & Flagship Skill** | **16 trang `/hub/`** song ngữ · **100 trang `/skill/`** | [Hub chuyên đề](https://vasbuilder.com/hub/) |
| **Blog hướng dẫn thực chiến** | **134 bài viết song ngữ** (`/blog/` & `/en/blog/`) | [Blog VAS](https://vasbuilder.com/blog/) |
| **Nguồn cấp & Chuẩn AI** | RSS 2.0 (`/feed.xml`, `/en/feed.xml`) · `/llms.txt` | [feed.xml](https://vasbuilder.com/feed.xml) · [llms.txt](https://vasbuilder.com/llms.txt) |
| **Tác giả & Duy trì** | **Huy Tran** (`@huytran1120`) | [Bài giới thiệu chi tiết](https://vasbuilder.com/blog/gioi-thieu-du-an-vas-va-tac-gia-huy-tran/) |

<a id="kien-truc"></a>
## 2. 4 Trụ cột kiến trúc của VAS

1. **Zero-NPX / Zero External Dependencies:** Toàn bộ CLI (`vas.py` / `./vas`) viết hoàn toàn bằng **thư viện chuẩn Python 3** — không cài Node package bên thứ ba, không chạy `npx`, hoạt động ổn định trên macOS, Linux, Windows và CI/CD.
2. **Progressive Disclosure (Nạp tri thức theo nhu cầu):** Agent chỉ quét phần YAML frontmatter gọn nhẹ (`name`, `description`) lúc khởi động và chỉ nạp toàn văn `SKILL.md` cùng `scripts/`, `examples/`, `references/` khi tác vụ thực sự cần — tránh phình cửa sổ ngữ cảnh.
3. **An toàn Zero-Clone & Xác thực SHA-256:** Mọi skill đều có tệp manifest tĩnh gắn với commit cụ thể kèm dung lượng và mã băm **SHA-256** cho từng tệp. Quá trình cài CLI dùng khóa tệp đa nền tảng (`fcntl` / `msvcrt`) và thao tác ghi an toàn để không làm hỏng thư mục dự án.
4. **Minh bạch nguồn gốc & Bản quyền:** Mọi skill tuyển chọn từ cộng đồng đều giữ nguyên tác giả, repo nguồn, `LICENSE` và `NOTICE`. Các bản thay thế viết mới độc lập (như `pdf`, `docx`, `pptx`, `xlsx`) được ghi rõ dưới giấy phép MIT.

<a id="bat-dau"></a>
## 3. Bắt đầu nhanh

### Cách 1: Cài trực tiếp từ website (không cần clone repo)

1. Mở [thư viện VAS](https://vasbuilder.com/?lang=vi) và tìm theo công việc, chẳng hạn `kiểm thử web`, `frontend-design` hoặc `code review`.
2. Mở skill, xem runbook và chọn đúng agent bạn đang sử dụng.
3. Bấm **Copy Agent Prompt** và dán thẳng vào khung chat với agent trong dự án cần cài.

> Agent cần quyền truy cập mạng và ghi tệp để tải đúng danh sách tệp theo manifest và đối chiếu SHA-256. Sau khi cài, nạp lại danh sách skill nếu ứng dụng yêu cầu. Công cụ, tài khoản và kết nối MCP mà từng skill cần được thiết lập riêng theo runbook.

<a id="cai-bang-cli"></a>
### Cách 2: Cài và quản lý bằng CLI (Zero-NPX)

Yêu cầu **Git** và **Python 3.9+**. Trên macOS/Linux có thể dùng `./vas` thay cho `python3 vas.py` (trên Windows dùng `python`).

```bash
git clone https://github.com/huytran1120/vie-agentic-skills.git
cd vie-agentic-skills
python3 vas.py search "code review"
python3 vas.py show code-review
```

Ví dụ cài `code-review` cho **Claude Code** (thay `/path/to/my-app` bằng đường dẫn dự án thật; `--dest` trỏ tới **thư mục chứa các skill**):

```bash
python3 vas.py install code-review --target claude --mode copy --dest "/path/to/my-app/.claude/skills"
python3 vas.py status --target claude --dest "/path/to/my-app/.claude/skills"
```

Mở dự án trong Claude Code và thử lệnh:

> Dùng skill `code-review` để rà soát thay đổi hiện tại. Ghi rõ vị trí của từng vấn đề và cách tái hiện.

Khi cần gỡ cài đặt, truyền đúng thư mục đích đã cài:

```bash
python3 vas.py uninstall code-review --target claude --dest "/path/to/my-app/.claude/skills"
```

| Tùy chọn CLI | Tác dụng |
| --- | --- |
| `--mode copy` | Sao chép skill vào dự án. Khi muốn cập nhật sau khi `git pull` VAS, chạy lại `install` với cùng ID và thư mục đích. |
| `--mode link` | Tạo symlink trỏ về bản trong kho VAS trên máy *(mặc định)*. Giữ kho VAS ở cùng đường dẫn để symlink luôn hợp lệ. |
| `--global` | Cài vào thư mục người dùng của agent để dùng chung trên nhiều dự án. |
| `--dest` | Chỉ định trực tiếp thư mục đích. Khi bỏ cả `--dest` và `--global`, VAS tính đường dẫn theo thư mục làm việc hiện tại. |

Chạy `python3 vas.py --help` hoặc `python3 vas.py install --help` để xem đầy đủ tham số. Với skill có tiền tố thư mục (namespaced), dùng ID đầy đủ như `blender-skills/blender-director`.

**Trước khi cài**, dùng `./vas show <skill_id>` để xem nguồn và tình trạng rà soát. Nhãn rủi ro đến từ metadata. Khi thiếu dữ liệu, VAS hiển thị `unknown`. Hãy đọc script, quyền truy cập và giấy phép của từng skill. [Quy trình kiểm tra nguồn và ghi nhận rà soát](docs/skill-review-policy.md).

### Dùng VAS Memory giữa các agent

Lưu quy tắc đã duyệt trên máy, chọn theo dự án hoặc workflow và xuất ngữ cảnh cho phiên làm việc. Xem lệnh và cách hoàn tác trong [hướng dẫn VAS Memory 3.4](docs/plans/vas-memory-3-4.md).

### Kiểm tra dự án bằng VAS Doctor

Chạy từ bản clone VAS. Bỏ đường dẫn để kiểm tra thư mục hiện tại. Với monorepo, trỏ thẳng đến thư mục ứng dụng cần xem.

```bash
./vas doctor --lang vi --explain
./vas doctor "/path/to/my-app" --target codex --lang vi --explain
python3 vas.py doctor "/path/to/my-app" --json --strict
```

Doctor chỉ đọc dữ liệu cục bộ. Lệnh nhận diện công nghệ qua các tệp ở gốc dự án, cấu hình phụ thuộc Python/Node, GitHub Actions và trang blog. Doctor kiểm tra các thư mục skill của agent trong dự án, báo liên kết hỏng, biên nhận cài đặt lỗi, thư mục thiếu và bản sao `SKILL.md` khác kho VAS hiện tại. Với `copy-differs`, hãy xem lại phần đã sửa trước khi cài cập nhật.

- `--target` chọn thư mục để lọc gợi ý skill và pack. Mặc định là `workspace` (`.agents/skills`). Doctor kiểm tra lỗi ở tất cả thư mục agent trong dự án.
- `--explain` hiện tệp hoặc dependency làm căn cứ và các skill còn thiếu trong từng pack. Dùng `./vas show <id>` để đọc kỹ trước khi cài.
- `--json` xuất báo cáo đầy đủ ra stdout, gồm đường dẫn dự án và ID skill. `--strict` trả mã 1 khi có vấn đề chẩn đoán. Gợi ý cài thêm vẫn trả mã 0.

<a id="chon-agent"></a>
## 4. Hỗ trợ đa Agent & Thư mục cài

| Agent | `--target` | Thư mục trong dự án | Thư mục với `--global` |
| --- | --- | --- | --- |
| **Google Antigravity** | `antigravity` | `.agents/skills/` | `~/.gemini/antigravity/skills/` |
| **OpenAI Codex** | `codex` | `.codex/skills/` | `~/.codex/skills/` |
| **Claude Code** | `claude` | `.claude/skills/` | `~/.claude/skills/` |
| **Cursor** | `cursor` | `.cursor/skills/` | `~/.cursor/skills/` |
| **Windsurf** | `windsurf` | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` |
| **Cline** | `cline` | `.cline/skills/` | `~/.cline/skills/` |
| **GitHub Copilot CLI** | `copilot` | `.github/skills/` | `~/.copilot/skills/` |
| **Gemini CLI** | `gemini` | `.gemini/skills/` | `~/.gemini/skills/` |
| **Thư mục dùng chung** (OpenCode, Roo Code) | `workspace` | `.agents/skills/` | `~/.agents/skills/` |

Đây là các đường dẫn chuẩn do **CLI VAS** quản lý. Chọn `--target workspace` cho các agent đọc thư mục chung `.agents/skills/`, hoặc dùng `--dest` với thư mục tùy chỉnh. Tham khảo thêm cách nạp skill tại [tài liệu OpenCode](https://opencode.ai/docs/skills/) và [tài liệu Roo Code](https://roocodeinc.github.io/Roo-Code/features/skills/).

<a id="tim-skill"></a>
## 5. Tìm skill theo công việc & Bộ sưu tập

| Nhóm công việc | Skill tiêu biểu để bắt đầu |
| --- | --- |
| Kiến trúc đa Agent & đánh giá skill | [`ai-agents-architect`](skills/ai-agents-architect/SKILL.md), [`skillevaluator`](skills/skillevaluator/SKILL.md) |
| Rà soát mã nguồn & gỡ lỗi | [`code-review`](skills/code-review/SKILL.md), [`systematic-debugging`](skills/systematic-debugging/SKILL.md) |
| Dựng & tinh chỉnh giao diện UI/UX | [`frontend-design`](skills/frontend-design/SKILL.md), [`impeccable`](skills/impeccable/SKILL.md) |
| Kiểm thử ứng dụng web | [`webapp-testing`](skills/webapp-testing/SKILL.md) |
| Xử lý tài liệu văn phòng (MIT) | [`pdf`](skills/pdf/SKILL.md), [`docx`](skills/docx/SKILL.md), [`pptx`](skills/pptx/SKILL.md), [`xlsx`](skills/xlsx/SKILL.md) |
| Truy vấn & phân tích dữ liệu | [`bigquery-sql`](skills/bigquery-sql/SKILL.md) |
| Dựng video & xử lý âm thanh | [`ffmpeg-skill`](skills/ffmpeg-skill/SKILL.md), [`watch`](skills/watch/SKILL.md) |

<details>
<summary>Số lượng skill trong một số danh mục chính</summary>

| Chuyên môn | Mã danh mục | Số skill |
| --- | --- | ---: |
| Phát triển phần mềm | `development` | 326 |
| Bảo mật | `security` | 309 |
| Vận hành và triển khai | `devops` | 232 |
| Điện toán đám mây | `cloud` | 240 |
| Kiểm thử | `testing` | 62 |
| AI và học máy | `ai-ml` | 375 |

</details>

### VAS Arena Benchmark

[Xem kết quả 30 lượt thử](https://vasbuilder.com/arena/benchmark/) · [English](https://vasbuilder.com/en/arena/benchmark/) · [Dữ liệu và mã nguồn](data/arena-benchmark/)

Cả ba CLI nhận cùng 10 đề tiếng Anh từ Remix, mỗi đề kèm mô tả ba skill. Mỗi lượt có tối đa 240 giây để trả mã nguồn lần đầu. Người chấm kiểm tra sản phẩm riêng theo bốn tiêu chí. Tổng điểm và trung vị thời gian chỉ tính các đề có đủ ba câu trả lời. Xem [quy trình tái lập](docs/arena-benchmark.md) để biết cách chạy và diễn giải kết quả.

Claude Code dùng Qwen2.5 Coder 3B cục bộ qua llama.cpp. Codex dùng phiên ChatGPT, Antigravity dùng hạn mức tài khoản với tùy chọn dùng thêm credit đã tắt. Mỗi cấu hình chỉ chạy một lần cho mỗi đề. Không dùng số liệu này để xếp hạng model Claude của Anthropic.

### VAS Arena

[So sánh ba agent trên 10 đề Remix](https://vasbuilder.com/arena/) · [English](https://vasbuilder.com/en/arena/)

1. Chọn một đề, ví dụ [Dashboard](https://vasbuilder.com/arena/dashboard/). Mở ba bản sao sạch của VAS ở cùng commit. Trong từng bản, dùng lệnh cài tương ứng với Claude Code, Codex hoặc Antigravity.
2. Mở phiên mới với từng agent và dán cùng prompt. Dùng chung dữ liệu đầu vào, thời gian và số lần thử. Bạn tự chạy agent trong môi trường của mình.
3. Xem ảnh, video hoặc mã dạng văn bản, ghi model và bằng chứng rồi chấm bốn tiêu chí. Mỗi mục đạt được một điểm. Bảng tổng chỉ tính các đề đã lưu và chấm đủ cả ba agent trong cùng ngôn ngữ.

Phiếu lưu trong trình duyệt. JSON xuất ra chứa ghi chú, model và điểm, không chứa tệp sản phẩm. Kiểm tra ghi chú trước khi chia sẻ. Kết quả cài đặt không đánh giá chất lượng đầu ra của agent.

### VAS Remix

[Thử 10 mẫu tiếng Việt](https://vasbuilder.com/remix/) hoặc [xem bản tiếng Anh](https://vasbuilder.com/en/remix/). Mỗi mẫu có demo, tệp tải về và ba skill. Chọn agent, chỉnh prompt rồi bấm **Remix mẫu này** để chép hướng dẫn cài đặt kèm yêu cầu vào một lần dán. Agent của bạn thực hiện công việc. Bạn cũng có thể chép từng phần hoặc cài bằng CLI.

Các bản trước và sau là ví dụ minh họa do tác giả dựng sẵn. Nút đánh dấu lưu mã mẫu trong trình duyệt. Nút chia sẻ chỉ gửi tiêu đề và liên kết chuẩn, giữ riêng phần prompt đã sửa.

Truy cập trực tiếp tại [vasbuilder.com/remix/](https://vasbuilder.com/remix/) (mã nguồn website được phát triển và deploy riêng; repo công khai này phân phối `skills/`, CLI `./vas` và tài liệu tham chiếu).

<a id="bo-suu-tap"></a>
### Bộ cài theo vai trò

Xem [10 bộ khởi đầu](https://vasbuilder.com/packs/) hoặc đọc [danh sách thành viên](docs/packs.json). Mỗi bộ cài 5 skill qua cùng cơ chế kiểm tra xung đột và ghi biên nhận của CLI.

```bash
./vas packs --lang vi
./vas install --pack frontend-ui --target codex
./vas install --pack video-creator --target claude
```

Trong thư viện, chọn công nghệ để nhận năm gợi ý và sao chép prompt cài chung. Mục đã lưu và mốc so sánh cập nhật được lưu trong trình duyệt. Link chia sẻ chứa ID skill, không chứa đường dẫn dự án.

Agent có thể đọc [chỉ mục danh mục](https://vasbuilder.com/api/categories.json), lấy trường `url` theo origin của VAS rồi đọc `manifest` của skill đã chọn. Kiểm tra đường dẫn, commit và SHA-256 của từng tệp trước khi cài.

### Bộ sưu tập & Hướng dẫn nổi bật

- **Thiết kế giao diện & DESIGN.md:** [10 repo GitHub cho Codex và Claude Code](https://vasbuilder.com/blog/thiet-ke-ui-voi-ai-10-repo-github/) · [Top 5 repo AI GitHub trending](https://vasbuilder.com/blog/top-5-repo-ai-github-trending-tuan-nay/).
- **Kiến trúc Agent & Harness:** [Google Research Harness²](https://vasbuilder.com/blog/google-research-harness2-recursive-agent-harnessing/) · [Chuyên đề AI/ML & LLM](https://vasbuilder.com/hub/ai-ml-va-llm/).
- **Video lập trình & 3D:** [DaVinci Resolve](docs/video-editor.md), [editonny](docs/editonny.md) và [Blender](skills/blender-skills/README.md).
- **Phát triển ứng dụng:** [Android](docs/android.md), [GameDev](docs/gamedev.md) và [Google Skills](data/google-skills-import.json).

Duyệt theo danh mục, tác giả hay nguồn gốc trên [website chính thức](https://vasbuilder.com/) hoặc tra toàn bộ ID trong [CATALOG.md](CATALOG.md).

<a id="kiem-dinh"></a>
## 6. Quy chuẩn kiểm định tự động

Mọi thay đổi trước khi hợp nhất vào `main` đều đi qua quy trình CI tự động gồm:

- **Kiểm thử CLI & toàn vẹn skill (unit tests Python & Cloudflare tests):** Kiểm tra hành vi CLI (`./vas`), cấu trúc `SKILL.md`, metadata nguồn gốc, giới hạn media `<= 2 MB` và đồng bộ `skills_index.json` / `CATALOG.md`.
- **Website chính thức:** Giao diện, blog song ngữ, Study, Gaming và bộ kiểm thử Chrome chạy riêng cho [vasbuilder.com](https://vasbuilder.com/).

<a id="cau-hoi"></a>
## 7. Xử lý sự cố

- **Agent chưa nhận ra skill vừa cài:** Chạy `python3 vas.py status` với cùng tùy chọn đã cài, xác nhận thư mục đích có tệp `SKILL.md`, sau đó nạp lại danh sách skill hoặc mở lại cửa sổ dự án.
- **Windows báo lỗi quyền khi tạo symlink:** Chuyển sang `--mode copy`, truyền đường dẫn Windows đầy đủ và giữ dấu ngoặc kép quanh đường dẫn có khoảng trắng.

<a id="xu-ly-xung-dot"></a>
### Xung đột thư mục khi cài

VAS lưu trạng thái cài đặt trong `.vas-manifest.json` và không ghi đè các thư mục tự tạo chưa do VAS quản lý. Nếu muốn thay thế một thư mục có sẵn, hãy sao lưu trước. Nếu tên thư mục thuộc một skill khác đã cài, chạy `status` để xem đúng ID rồi dùng `uninstall` trước khi cài mới.

<a id="dong-gop"></a>
## 8. Đóng góp & Phát triển

Đọc [hướng dẫn đóng góp](CONTRIBUTING.md) để đề xuất skill mới, báo lỗi hoặc gửi Pull Request. Khi gửi skill mới, vui lòng ghi rõ nguồn gốc, giữ nguyên giấy phép/ghi công và tránh trùng lặp. Xem thêm [quy tắc ứng xử](CODE_OF_CONDUCT.md) và [chính sách bảo mật](SECURITY.md).

| Đường dẫn | Nội dung |
| --- | --- |
| [`skills/`](skills/) | Runbook `SKILL.md`, script, tài nguyên và giấy phép từng skill. |
| [`vas.py`](vas.py) · [`vas`](vas) | CLI tìm kiếm, xem, cài đặt, đồng bộ và gỡ skill (Python stdlib). |
| [`data/`](data/) | Metadata nguồn, bản ghi nhập và đối chiếu giấy phép. |
| [`docs/`](docs/) | Tài liệu tham chiếu chuyên đề (`*.md`, `plans/`, `packs.json`). Website chính thức chạy tại [vasbuilder.com](https://vasbuilder.com/). |
| [`scripts/`](scripts/) · [`tests/`](tests/) | Tiện ích kiểm tra metadata/tài liệu, import skill và kiểm thử CLI. |

Chạy lệnh từ thư mục gốc của repo. Sau khi thêm/sửa skill hoặc metadata, đồng bộ lại chỉ mục bằng `python3 vas.py sync`. Website chính thức và các hướng dẫn tương tác trực tuyến được xuất bản tại [https://vasbuilder.com/](https://vasbuilder.com/) (đường dẫn cũ `https://vie-agentic-skills.vercel.app/` tự động chuyển hướng `308` sang domain mới).

<a id="nguon-va-giay-phep"></a>
## 9. Tác giả, Nguồn gốc & Giấy phép

- **Tác giả & Người duy trì:** [Huy Tran (`@huytran1120`)](https://github.com/huytran1120) — xem thêm câu chuyện phát triển dự án tại [Giới thiệu Vie Agentic Skill & tác giả Huy Tran](https://vasbuilder.com/blog/gioi-thieu-du-an-vas-va-tac-gia-huy-tran/).
- **Nguồn gốc:** Phát triển và mở rộng từ snapshot của [vietnam-agentic-skills](https://github.com/huytran1120/vietnam-agentic-skills). Tra cứu đầy đủ tác giả gốc và phiên bản nguồn trong [data/source-credits.json](data/source-credits.json) và [data/distribution-snapshot.json](data/distribution-snapshot.json).
- **Giấy phép:** **Công cụ CLI và mã nguồn VAS phát hành theo giấy phép [MIT](LICENSE).** Từng skill và tài nguyên đi kèm có thể áp dụng giấy phép riêng (bao gồm một số mục giới hạn phi thương mại). Vui lòng xem tệp `LICENSE`, `NOTICE` hoặc metadata nguồn của từng skill trước khi sử dụng hoặc phân phối lại.

### Thử VAS Studio

Từ một mẫu Remix, chọn **Mở trong Studio** rồi lưu dự án. Bạn có thể đổi agent,
ghi tiến độ và tải bản sao JSON. Để chọn quy tắc cho phiên hiện tại, mở bản xuất
từ `./vas memory export --format json --output context.json` trong Studio.
Dự án lưu trong trình duyệt theo từng địa chỉ website. Bản Preview có kho dữ liệu riêng.

### Kiểm tra kết quả trong Studio 4.2

Mở [mẫu Frontend](https://vasbuilder.com/remix/frontend/) trong Studio, chọn **Kiểm tra kết quả** rồi mở tệp HTML. Studio đo tràn ngang ở 320, 390 và 1440 px trên bản bố cục tĩnh, không chạy JavaScript hay tải tài nguyên ngoài. Xác nhận tương tác trên trang thật. Mẫu video đọc kích thước và thời lượng MP4. Mẫu ảnh ứng dụng kiểm tra ba ảnh PNG.

Cả 10 mẫu dùng tiêu chí Arena. Đánh dấu mục đạt hoặc cần sửa, ghi bằng chứng, chọn agent rồi sao chép prompt. Chọn **Lưu tiến độ** để giữ đánh giá trong dự án. Tệp gốc và quy tắc Memory đã chọn không đi vào bản sao. Nội dung bạn tự nhập trong ghi chú sẽ được lưu.

### VAS Trust 4.1

Tra cứu [báo cáo quét tĩnh](https://vasbuilder.com/trust/) trước khi cài. Điểm càng cao, rủi ro ước tính càng lớn. Xem cả cảnh báo, giới hạn và khuyến cáo của công cụ. Kết quả không bảo đảm an toàn. Lệnh `./vas doctor` đối chiếu nội dung cài đặt có biên nhận với dữ liệu quét tại máy. Xem [quy trình cập nhật](docs/plans/vas-trust-studio-verification.md).
