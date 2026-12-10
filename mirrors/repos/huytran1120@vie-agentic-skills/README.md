# Vie Agentic Skill (VAS)

**Thư viện skill và công cụ CLI cho trợ lý AI lập trình.**

VAS tập hợp **5.740 skill** thuộc **119 danh mục**, từ rà soát mã nguồn, kiểm thử và phát triển giao diện đến xử lý dữ liệu, tài liệu và video. Mỗi skill có một tệp `SKILL.md` giải thích khi nào nên dùng, cần chuẩn bị gì, các bước thực hiện và cách kiểm tra kết quả. Một số skill có thêm script, ví dụ hoặc tài liệu tham khảo.

[![CI Tests & Catalog Verification](https://github.com/huytran1120/vie-agentic-skills/actions/workflows/test.yml/badge.svg)](https://github.com/huytran1120/vie-agentic-skills/actions/workflows/test.yml)

**[Mở thư viện](https://vie-agentic-skills.vercel.app/?lang=vi)** · [Blog và hướng dẫn](https://vie-agentic-skills.vercel.app/blog/) · [Danh mục đầy đủ](CATALOG.md) · [Đóng góp](CONTRIBUTING.md)

- [Bắt đầu](#bat-dau)
- [Cài bằng CLI](#cai-bang-cli)
- [Agent và thư mục cài](#chon-agent)
- [Tìm skill theo công việc](#tim-skill)
- [Xử lý sự cố](#cau-hoi)
- [Đóng góp và phát triển](#dong-gop)
- [Nguồn và giấy phép](#nguon-va-giay-phep)

<a id="vietnamese"></a>
<a id="bat-dau"></a>
## Bắt đầu

### Cài một skill từ website

1. Mở [thư viện VAS](https://vie-agentic-skills.vercel.app/?lang=vi) và tìm theo công việc, chẳng hạn `kiểm thử web` hoặc `frontend-design`.
2. Mở skill, đọc hướng dẫn và chọn agent đang dùng.
3. Bấm **Copy Agent Prompt** và dán vào cuộc trò chuyện với agent trong dự án cần cài.

Agent cần quyền truy cập mạng và ghi tệp để tải nội dung theo manifest và đối chiếu SHA-256. Sau khi cài, nạp lại danh sách skill nếu ứng dụng yêu cầu. Công cụ, tài khoản và kết nối MCP mà từng skill cần được thiết lập riêng theo runbook.

<a id="cai-bang-cli"></a>
## Cài và quản lý bằng CLI

Cần Git và Python 3.9 trở lên. CLI dùng thư viện chuẩn Python. Trên macOS và Linux, có thể dùng `./vas` thay cho `python3 vas.py`. Trên Windows, dùng `python` nếu đó là tên lệnh Python trên máy.

```bash
git clone https://github.com/huytran1120/vie-agentic-skills.git
cd vie-agentic-skills
python3 vas.py search "code review"
python3 vas.py show code-review
```

Ví dụ cài `code-review` cho Claude Code. Thay `/path/to/my-app` bằng đường dẫn tới dự án của bạn. `--dest` trỏ đến **thư mục chứa các skill**.

```bash
python3 vas.py install code-review --target claude --mode copy --dest "/path/to/my-app/.claude/skills"
python3 vas.py status --target claude --dest "/path/to/my-app/.claude/skills"
```

Mở dự án đó trong Claude Code và thử yêu cầu sau.

> Dùng skill `code-review` để rà soát thay đổi hiện tại. Ghi rõ vị trí của từng vấn đề và cách tái hiện.

Khi cần gỡ, dùng đúng thư mục đích đã cài.

```bash
python3 vas.py uninstall code-review --target claude --dest "/path/to/my-app/.claude/skills"
```

| Lựa chọn | Tác dụng |
| --- | --- |
| `--mode copy` | Sao chép skill. Để cập nhật sau khi tải bản mới của VAS, chạy lại `install` với cùng ID và thư mục đích. |
| `--mode link` | Tạo symlink đến bản trong kho VAS trên máy. Đây là chế độ mặc định. Giữ kho VAS ở cùng đường dẫn. |
| `--global` | Cài vào thư mục người dùng của agent để dùng trên nhiều dự án. |
| `--dest` | Chỉ định thư mục chứa skill. Khi bỏ `--dest` và `--global`, VAS tính đường dẫn cài từ thư mục đang chạy lệnh. |

Xem tất cả tham số với `python3 vas.py --help` hoặc `python3 vas.py install --help`. Skill có tiền tố thư mục cần dùng ID đầy đủ, ví dụ `blender-skills/blender-director`.

<a id="chon-agent"></a>
## Agent và thư mục cài

| Agent | `--target` | Trong dự án | Với `--global` |
| --- | --- | --- | --- |
| Google Antigravity | `antigravity` | `.agents/skills/` | `~/.gemini/antigravity/skills/` |
| OpenAI Codex | `codex` | `.codex/skills/` | `~/.codex/skills/` |
| Claude Code | `claude` | `.claude/skills/` | `~/.claude/skills/` |
| Cursor | `cursor` | `.cursor/skills/` | `~/.cursor/skills/` |
| Windsurf | `windsurf` | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` |
| Cline | `cline` | `.cline/skills/` | `~/.cline/skills/` |
| GitHub Copilot CLI | `copilot` | `.github/skills/` | `~/.copilot/skills/` |
| Gemini CLI | `gemini` | `.gemini/skills/` | `~/.gemini/skills/` |
| Thư mục dùng chung | `workspace` | `.agents/skills/` | `~/.agents/skills/` |

Đây là các đường dẫn mà **CLI VAS** sử dụng. Chọn `--target workspace` khi agent đọc thư mục dùng chung `.agents/skills/`. Với thư mục skill riêng, truyền đường dẫn trực tiếp bằng `--dest`. Xem cách các agent đọc thư mục skill trong [tài liệu OpenCode](https://opencode.ai/docs/skills/) và [tài liệu Roo Code](https://roocodeinc.github.io/Roo-Code/features/skills/).

<a id="tim-skill"></a>
## Tìm skill theo công việc

| Công việc | Skill để thử |
| --- | --- |
| Rà soát mã nguồn | [`code-review`](skills/code-review/SKILL.md) |
| Dựng và tinh chỉnh giao diện | [`frontend-design`](skills/frontend-design/SKILL.md), [`impeccable`](skills/impeccable/SKILL.md) |
| Kiểm thử ứng dụng web | [`webapp-testing`](skills/webapp-testing/SKILL.md) |
| Làm việc với tài liệu | [`pdf`](skills/pdf/SKILL.md), [`docx`](skills/docx/SKILL.md), [`pptx`](skills/pptx/SKILL.md), [`xlsx`](skills/xlsx/SKILL.md) |
| Truy vấn dữ liệu BigQuery | [`bigquery-sql`](skills/bigquery-sql/SKILL.md) |
| Xử lý video và âm thanh | [`ffmpeg-skill`](skills/ffmpeg-skill/SKILL.md), [`watch`](skills/watch/SKILL.md) |

<details>
<summary>Số lượng trong một số danh mục</summary>

| Chuyên môn | Mã danh mục | Số skill |
| --- | --- | ---: |
| Phát triển phần mềm | `development` | 325 |
| Bảo mật | `security` | 308 |
| Vận hành và triển khai | `devops` | 216 |
| Điện toán đám mây | `cloud` | 235 |
| Kiểm thử | `testing` | 60 |
| AI và học máy | `ai-ml` | 365 |

</details>

<a id="bo-suu-tap"></a>
### Bộ sưu tập và ví dụ

- **Thiết kế giao diện** · [10 repo GitHub cho Codex và Claude Code](https://vie-agentic-skills.vercel.app/blog/thiet-ke-ui-voi-ai-10-repo-github/), kèm ví dụ viết `DESIGN.md`, dựng trang giá và rà soát giao diện.
- **Video và 3D** · [DaVinci Resolve](docs/video-editor.md), [editonny](docs/editonny.md) và [Blender](skills/blender-skills/README.md).
- **Phát triển ứng dụng** · [Android](docs/android.md), [GameDev](docs/gamedev.md) và [Google Skills](data/google-skills-import.json).

Duyệt theo danh mục, tác giả hay nguồn trên [website](https://vie-agentic-skills.vercel.app/) hoặc xem toàn bộ ID trong [CATALOG.md](CATALOG.md).

<a id="cau-hoi"></a>
## Xử lý sự cố

- **Agent chưa thấy skill.** Chạy `status` với cùng tùy chọn cài, kiểm tra thư mục có `SKILL.md`, rồi nạp lại danh sách skill hoặc mở lại dự án.
- **Windows báo lỗi khi tạo symlink.** Dùng `--mode copy` và đường dẫn Windows thật. Giữ dấu ngoặc kép quanh đường dẫn chứa khoảng trắng.

<a id="xu-ly-xung-dot"></a>
### Xung đột thư mục khi cài

VAS lưu thông tin bản cài trong `.vas-manifest.json` và giữ nguyên các thư mục chưa do VAS quản lý. Nếu cần dời một thư mục tự tạo để cài skill, hãy sao lưu trước. Nếu tên thư mục thuộc một skill khác, dùng `status` để xác định ID rồi gỡ đúng bản cài. Nếu bản kê hỏng, khôi phục từ bản sao lưu trước khi tiếp tục.

<a id="dong-gop"></a>
## Đóng góp và phát triển

Đọc [hướng dẫn đóng góp](CONTRIBUTING.md) để đề xuất skill, báo lỗi hoặc gửi pull request. Khi gửi skill mới, ghi rõ nguồn và giấy phép, giữ các tệp ghi công và tránh thêm bản trùng. Xem [quy tắc ứng xử](CODE_OF_CONDUCT.md) và [cam kết khả năng tiếp cận](ACCESSIBILITY.md). Báo lỗ hổng qua kênh riêng trong [chính sách bảo mật](SECURITY.md).

| Đường dẫn | Nội dung |
| --- | --- |
| [`skills/`](skills/) | Runbook `SKILL.md`, tài nguyên và giấy phép của từng skill. |
| [`vas.py`](vas.py) | CLI tìm, xem, cài, cập nhật và gỡ skill. |
| [`data/`](data/) | Metadata, nguồn và bản ghi nhập. |
| [`docs/`](docs/) | Website tĩnh, blog và tài liệu hướng dẫn. |
| [`scripts/`](scripts/) · [`tests/`](tests/) | Build website, kiểm tra dữ liệu, CLI và giao diện. |

Chạy từ thư mục gốc của repo. Sau khi sửa skill hoặc metadata, chạy `python3 vas.py sync` để cập nhật các tệp chỉ mục. Để xem website tại máy, chạy lệnh sau rồi mở [bản xem trước](http://127.0.0.1:8765/docs/).

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

<a id="nguon-va-giay-phep"></a>
## Nguồn và giấy phép

VAS do [Huy Tran](https://github.com/huytran1120) tuyển chọn và duy trì, phát triển từ snapshot của [vietnam-agentic-skills](https://github.com/huytran1120/vietnam-agentic-skills). Xem [ghi nhận nguồn](data/source-credits.json) và [bản ghi snapshot](data/distribution-snapshot.json) để tra tác giả và phiên bản nguồn.

**Công cụ VAS phát hành theo [MIT](LICENSE).** Skill và tài nguyên đi kèm có thể mang giấy phép khác, gồm cả các mục giới hạn sử dụng phi thương mại. Xem `LICENSE`, `NOTICE` hoặc thông tin nguồn của từng skill trước khi sử dụng hay phân phối lại.
