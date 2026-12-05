"""构建器公共常量与工具函数。"""

import re
from html import escape as html_escape
from pathlib import Path

WATERMARK = "DornGames @Koloyaaa Léo WEE 出品: foreign-academic-translator-skill"

_HANDOUT_COMPLETION_MARKER_RE = re.compile(
    r"(?m)^[ \t]*<!--\s*HANDOUT_COMPLETION_SLOT:[A-Za-z0-9_.-]+\s*-->[ \t]*\r?\n?"
)
_HANDOUT_COMPLETION_HTML_RE = re.compile(
    r"(?s)<!--\s*HANDOUT_COMPLETION_SLOT:[A-Za-z0-9_.-]+\s*-->\s*"
    r"<blockquote(?:\s[^>]*)?>(.*?)</blockquote>"
)


def strip_handout_completion_markers(markdown_text: str) -> str:
    """Remove internal completion anchors from the user-facing Markdown file."""
    return _HANDOUT_COMPLETION_MARKER_RE.sub("", markdown_text)


def mark_handout_completion_blocks(body_html: str) -> str:
    """Turn anchored Markdown blockquotes into tagged blocks for format adapters."""
    return _HANDOUT_COMPLETION_HTML_RE.sub(
        lambda match: '<blockquote class="smart-completion">' + match.group(1) + "</blockquote>",
        body_html,
    )


def wrap_handout_completion_details(body_html: str) -> str:
    """Wrap tagged blocks in a closed-by-default HTML disclosure element."""
    return re.sub(
        r'(?s)<blockquote class="smart-completion">(.*?)</blockquote>',
        '<details class="smart-completion"><summary>智能补全（点击查看）</summary>'
        '<blockquote class="smart-completion">\\1</blockquote></details>',
        body_html,
    )

# 匹配带 data-en 的术语 span（保留原开/闭标签与属性，只在内层内容上补括号）
_SPAN_RE = re.compile(r'(<span\b[^>]*data-en="([^"]+)"[^>]*>)(.*?)(</span>)', re.DOTALL)
_SOURCE_MARKER_MD_LINE_RE = re.compile(
    r"(?m)^[ \t]*\*\*(来源：(?:(?:PDF|PPT|原文)第\s*\d+\s*页))\*\*[ \t]*\r?$"
)


def annotate_first_occurrences(text: str) -> str:
    """为每个术语的首次出现自动补上“（原文）”括号标注，后续出现不再标注。"""
    seen = set()

    def _replace(m: re.Match) -> str:
        opening, en, content, closing = m.groups()
        if en in seen:
            return m.group(0)
        seen.add(en)
        annot = "（" + en + "）"
        # 防御：span 内容已含括号（中文或英文）时不再追加“（原文）”，避免双括号/英文括号叠加
        if annot in content or any(ch in content for ch in "（）()"):
            return m.group(0)
        return opening + content + annot + closing

    return _SPAN_RE.sub(_replace, text)


def _replace_source_markers_outside_code(markdown_text: str, replace) -> str:
    """Keep fenced and indented code literal while styling standalone labels."""
    result = []
    fence_char = None
    fence_length = 0
    for line in markdown_text.splitlines(keepends=True):
        if fence_char:
            result.append(line)
            if re.match(r"^ {0,3}" + re.escape(fence_char) + r"{" + str(fence_length) + r",}[ \t]*(?:\r?\n)?$", line):
                fence_char = None
            continue
        opening = re.match(r"^ {0,3}(`{3,}|~{3,})", line)
        if opening:
            fence_char = opening.group(1)[0]
            fence_length = len(opening.group(1))
            result.append(line)
        elif line.startswith(("    ", "\t")):
            result.append(line)
        else:
            result.append(_SOURCE_MARKER_MD_LINE_RE.sub(replace, line))
    return "".join(result)


def style_source_markers(markdown_text: str) -> str:
    """Render standalone source-page labels as centered HTML markers."""
    def replace(match: re.Match) -> str:
        label = html_escape(match.group(1))
        return (
            "\n\n"
            '<p class="source-marker">'
            '<span class="source-marker-line" aria-hidden="true"></span>'
            f'<span class="source-marker-label">{label}</span>'
            '<span class="source-marker-line" aria-hidden="true"></span>'
            '</p>\n\n'
        )

    return _replace_source_markers_outside_code(markdown_text, replace)


# 公式占位符保护：markdown 转换前先把 LaTeX 公式替换为占位符 @@MATHn@@，
# 避免公式中的 `_`（如 v_x）与 `*` 被 markdown 转成 <em>/<strong> 把公式切碎，
# 也避免行间公式以字面 $$...$$ 落入正文。匹配优先级与 docx_builder 的公式正则一致：
# 先 $$...$$ 与 \[...\]（行间），再 $...$ 与 \(...\)（行内）。
_MATH_RE = re.compile(
    r"\$\$(.+?)\$\$"        # $$...$$（行间）
    r"|\\\[(.+?)\\\]"       # \[...\]（行间，兼容兜底）
    r"|\$(.+?)\$"           # $...$（行内）
    r"|\\\((.+?)\\\)",      # \(...\)（行内，兼容兜底）
    re.DOTALL,
)


def protect_math(text: str):
    """把文本中的 LaTeX 公式替换为 @@MATHn@@ 占位符，返回 (protected_text, math_list)。

    math_list 按出现顺序保存原始公式文本（含 $...$ / $$...$$ 等定界符），
    配合 restore_math 原样还原，保证 markdown 转换后公式仍以完整形式存在。
    """
    math_list = []

    def _replace(m: re.Match) -> str:
        math_list.append(m.group(0))
        return "@@MATH%d@@" % (len(math_list) - 1)

    return _MATH_RE.sub(_replace, text), math_list


def restore_math(text: str, math_list) -> str:
    """把 @@MATHn@@ 占位符按顺序还原为原始公式文本。"""
    for i, latex in enumerate(math_list):
        text = text.replace("@@MATH%d@@" % i, latex)
    return text


# 兜底 CSS（当项目 templates/html_style.css 不存在时使用）
_FALLBACK_CSS = """
body { font-family: 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif; max-width: 1100px; margin: 30px auto; padding: 20px 30px; line-height: 1.8; color: #1e2a3a; background: #fafbfc; }
h1 { color: #0b2a4a; font-size: 1.9em; font-weight: 800; letter-spacing: 2px; line-height: 1.35; background: linear-gradient(135deg, #eaf3fa, #f8fbfd); border-left: 8px solid #2a7a9c; border-radius: 8px; box-shadow: 0 2px 10px rgba(11,42,74,0.10); padding: 18px 24px; margin: 0 0 30px 0; }
h2 { color: #0e3a55; font-size: 1.5em; font-weight: 800; letter-spacing: 1px; margin-top: 40px; margin-bottom: 16px; background: #e3f0f7; border-left: 7px solid #2a7a9c; border-bottom: 2px solid #c3d8e6; border-radius: 6px; padding: 12px 16px; }
h3 { position: relative; color: #124a6b; font-size: 1.24em; font-weight: 700; margin-top: 26px; margin-bottom: 12px; padding: 8px 14px 8px 28px; background: linear-gradient(to right, #e8f3f9, #ffffff); border-radius: 6px; }
h3::before { content: ""; position: absolute; left: 13px; top: 50%; transform: translateY(-50%); width: 8px; height: 8px; border-radius: 50%; background: #f5b86e; }
p { margin: 1em 0; text-align: justify; }
hr { border: none; border-top: 2px dashed #d0d7de; margin: 25px 0; }
table { border-collapse: collapse; width: 100%; margin: 20px 0; }
th, td { border: 1px solid #d8e0e8; padding: 8px 12px; }
th { background: #1a3c5e; color: #ffffff; text-align: left; }
.concept-table { width: 100%; border-collapse: collapse; }
.concept-table th { background: #1a3c5e; color: white; padding: 8px; }
.concept-table td { border: 1px solid #ddd; padding: 8px; }
span[data-en] { background: #fff1d6; padding: 2px 6px; border-radius: 4px; font-weight: 600; color: #8a5a1a; border-bottom: 2px solid #f5b86e; cursor: help; }
p.source-marker { display:flex; align-items:center; gap:12px; width:100%; box-sizing:border-box; margin:.35em 0 1.25em; color:#87919C; font-size:.84em; font-weight:500; line-height:1.3; text-align:center; }
p.source-marker::before, p.source-marker::after { content:""; display:block; flex:1 1 auto; min-width:8px; border-top:1px dashed currentColor; }
p.source-marker-label { flex:0 0 auto; white-space:nowrap; }
p.source-marker-line { display:none; }
"""


def load_css() -> str:
    """读取项目内置样式 templates/html_style.css，不存在则返回兜底 CSS。"""
    css_path = Path(__file__).parent.parent.parent / "templates" / "html_style.css"
    if css_path.exists():
        with open(css_path, "r", encoding="utf-8") as f:
            return f.read()
    return _FALLBACK_CSS
