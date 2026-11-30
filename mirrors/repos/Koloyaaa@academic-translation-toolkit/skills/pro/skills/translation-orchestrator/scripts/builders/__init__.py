"""格式构建器模块包：将 Markdown 译文转换为 HTML / DOCX / Markdown / PPTX。"""

from pathlib import Path

from .html_builder import build_html
from .docx_builder import build_docx
from .md_builder import build_markdown


def build_pptx(markdown_text: str, output_path: str | Path, asset_root: str | Path | None = None) -> str:
    """Load the PPTX builder only when a PowerPoint deck is requested."""
    from .pptx_builder import build_pptx as _build_pptx

    return _build_pptx(markdown_text, output_path, asset_root=asset_root)

__all__ = ["build_html", "build_docx", "build_markdown", "build_pptx"]
