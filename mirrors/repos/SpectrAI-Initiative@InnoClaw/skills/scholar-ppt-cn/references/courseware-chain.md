# 课件链：从 PPT 到网页与讲义

同一份材料，一次写作，三种交付。

## 1. 单文件 HTML 讲课页

- 内联 CSS/JS，无外链字体与图片，双击即开。
- 顶部一条可折叠说明：本轮哪些是真数据、哪些是占位。
- 键盘 ←/→ 翻页，右下角页码；打印时一页一张。
- 适合发给学生自查，不依赖任何服务器。

最小骨架：

```html
<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>课程标题</title>
<style>body{margin:0;font-family:"Hiragino Sans GB",sans-serif;background:#F7F4EE;color:#1A1A1A}
.slide{display:none;padding:8vh 10vw;height:100vh;box-sizing:border-box}
.slide.on{display:block}h1{color:#1F3A5F}</style></head>
<body><section class="slide on"><h1>标题</h1><p>一句结论</p></section>
<script>const s=[...document.querySelectorAll('.slide')];let i=0;addEventListener('keydown',e=>{if(e.key==='ArrowRight'&&i<s.length-1){s[i].classList.remove('on');s[++i].classList.add('on')}if(e.key==='ArrowLeft'&&i>0){s[i].classList.remove('on');s[--i].classList.add('on')}})</script>
</body></html>
```

## 2. reveal.js 网页演示

- 适合需要代码高亮、嵌套页、演讲者视图的场合。
- 目录结构：`index.html` + `slides/*.md`（用 reveal 的 markdown 插件）+ `assets/`。
- 离线使用就把 reveal 的 dist 目录拷进去，不引 CDN。

## 3. Quarto 讲义

```yaml
---
title: "课程名称"
author: "教师"
format:
  revealjs:
    theme: simple
    slide-number: true
    incremental: false
  pdf:
    toc: true
---
```

- `quarto render` 同时出 revealjs 与 PDF；PDF 用来打印，网页用来讲。
- 代码块用 `#| echo: false` 控制是否展示源码。

## 4. 高校备课文件链

| 文件 | 内容 | 验收 |
| --- | --- | --- |
| `01_教学大纲.md` | 课时、目标、考核方式 | 与学院模板字段对齐 |
| `02_讲稿.md` | 每页 2–3 句讲解 | 与 PPT 页序一致 |
| `03_板书设计.md` | 关键推导与图示 | 能在一面黑板上放下 |
| `04_习题与答案.md` | 5–8 题，含难度标 | 每题有参考答案 |
| `05_课后阅读.md` | 2 篇以内，标 DOI | 可访问 |

## 一致性检查

- PPT 页序 = 讲稿页序 = 板书顺序，三处对不上就返工。
- 网页版与 PPT 版的图表数据必须同源，不允许一处更新一处不改。
