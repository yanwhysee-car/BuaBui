#!/usr/bin/env python3
"""把 BuaBui 的 dist 构建产物打包成一个可独立分享的单文件 HTML。

用法：
    python scripts/build-standalone-html.py [输出路径]

原理：dist/index.html 里的 <script type="module" src> 与 <link rel="stylesheet">
都是本地路径，双击 HTML 时会因为 file:// 限制而加载失败。这里把 JS 与 CSS
直接内联进 HTML，图标改成 data URI，于是整个网站只有一个文件。
"""
from __future__ import annotations

import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
DEFAULT_OUT = ROOT / "BuaBui-standalone.html"


def read(p: pathlib.Path) -> str:
    return p.read_text(encoding="utf-8")


def inline(html: str) -> str:
    # <script type="module" crossorigin src="/assets/xxx.js"></script>
    script_re = re.compile(
        r'<script[^>]*\bsrc="([^"]+)"[^>]*></script>', re.IGNORECASE
    )

    def script_sub(m: re.Match[str]) -> str:
        src = m.group(1)
        path = DIST / src.lstrip("/")
        code = read(path)
        if "</script" in code.lower():
            raise SystemExit(f"{path.name} 含 </script>，无法安全内联")
        return (
            '  <script type="module">\n' + code + "\n  </script>"
        )

    html = script_re.sub(script_sub, html)

    # <link rel="stylesheet" href="/assets/xxx.css">
    css_re = re.compile(
        r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', re.IGNORECASE
    )

    def css_sub(m: re.Match[str]) -> str:
        path = DIST / m.group(1).lstrip("/")
        return "  <style>\n" + read(path) + "\n  </style>"

    html = css_re.sub(css_sub, html)

    # favicon -> data URI
    icon_re = re.compile(r'(<link[^>]*rel="icon"[^>]*href=")([^"]+)(")', re.IGNORECASE)

    def icon_sub(m: re.Match[str]) -> str:
        path = DIST / m.group(2).lstrip("/")
        if not path.exists():
            return m.group(0)
        mime = "image/svg+xml" if path.suffix == ".svg" else "image/png"
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return f"{m.group(1)}data:{mime};base64,{data}{m.group(3)}"

    html = icon_re.sub(icon_sub, html)
    return html


def main() -> None:
    out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT
    html = inline(read(DIST / "index.html"))
    leftovers = re.findall(r'(?:src|href)="(/[^"]+)"', html)
    if leftovers:
        raise SystemExit(f"仍存在未内联的本地路径：{leftovers}")
    out.write_text(html, encoding="utf-8")
    print(f"已生成 {out}  ({out.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
