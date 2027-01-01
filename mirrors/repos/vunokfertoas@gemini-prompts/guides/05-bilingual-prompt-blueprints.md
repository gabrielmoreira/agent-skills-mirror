# 05｜中英双语视频提示词架构与生产蓝图库

> 本手册提供一套结构化、可直接装配的 **中英双语视频提示词工程蓝图**，配套 [04-production-fidelity-standards.md](./04-production-fidelity-standards.md) 使用。所有模块均采用「字段契约 + 技术指令」结构，便于在不同 AI 视频模型（Seedance / Veo / Kling / Wan / MiniMax 等）及编码 Agent 中复用与自动校验。

---

## 一、提交前 4 项提示词静态质检清单

在把任何提示词发往图像或视频生成模型前，逐条执行快速扫描：

1. **拦截非物理图层动作词**：若指令同时要求「拖动 / 拖拽 / 选框缩放 / 控制点」与「界面 / 图层 / 编辑器」，立刻改为代码分层合成，不交给视频模型。
2. **拦截画面内嵌包装词**：删除正向要求生成「字幕、花字、角标、画中画边框、水印、贴纸」的句子，确保生成底片干净全画幅。
3. **改写否定引导词**：把「不要按压泵头 / 无外盒」等负面词改写为正面肯定描写（如「平顶旋盖闭合，仅单瓶裸瓶出镜」），防止模型因关键词触发而把禁画元素画出来。
4. **清除换主体残留描述**：替换产品或主角时，从原分镜词中彻底删去旧物体的颜色、部件与卖点词，避免新旧特征互相污染。

> **双语原则**：目标模型原生支持用户当前语言时，全套提示词统一用用户语言编写；若目标模型仅英文稳定生效，发往模型使用英文蓝图，同时在给用户的确认单中提供忠实中文对照。参考图标记（如 `@img1`）、角色 ID、商品印刷原文与精确台词原文一律不翻译。

---

## 二、蓝图 1：商品规格卡与固定商品锚定块

### 1. 商品 8 字段 JSON 规格卡
```json
{
  "item_id": "kumo_buds_case",
  "ref_files": [
    { "path": "assets/items/earbuds_case_front.png", "faces_cropped_verified": true }
  ],
  "brand_and_model": { "val": "Kumo Air 主动降噪蓝牙耳机充电盒", "src": "user" },
  "exact_print":     { "val": "KUMO AIR", "src": "visual_check" },
  "silhouette":      { "val": "圆角鹅卵石翻盖盒，正面居中单颗微型状态指示灯", "src": "visual_check" },
  "scale_anchor":    { "val": "约 6cm × 4.8cm × 2.4cm，可完整握于成年人掌心", "src": "visual_check" },
  "finish_palette":  { "val": "雾面陶瓷白外壳 + 香槟金细金属转轴嵌条", "src": "visual_check" },
  "mechanism":       { "val": "磁吸顶盖单手拇指向上轻推翻开，内嵌左右双耳腔体", "src": "visual_check" },
  "handling_mode":   { "val": "单手拇指推开顶盖展示耳机，另一手轻捏右耳取出", "src": "inferred" },
  "unit_count":      { "val": "1 套耳机含充电盒", "src": "visual_check" },
  "invariants": [
    "非开盖动作期间磁吸顶盖严密闭合",
    "正面灰色细体丝印居中清晰不变形"
  ]
}
```

### 2. 商品参考锚定蓝图（附加于单动作镜头词末尾）

**中文装配块**：
```text
[商品锁定：{item_id}]
- 参考源：{@img1, @img2}（仅提取商品本体，忽略参考图原有背景、人物或文字）。
- 外观事实：{brand_and_model}；表面印刷严格保持“{exact_print}”（无字则保持纯素无印刷）；外形 {silhouette}；比例尺度 {scale_anchor}；色泽材质 {finish_palette}；结构部件 {mechanism}；使用方式 {handling_mode}；出镜数量 {unit_count}。
- 全镜不变约束：{invariants 分号拼接}。从首帧到尾帧保持同一件实物的轮廓、比例、材质、印字与数量。
```
> 若以真实商品原图直接作为首帧启动，将参考源改为：`以本镜首帧画面中的商品实物为唯一外观基准`。

**English Assembly Block**:
```text
[PRODUCT LOCK: {item_id}]
- Reference input: {@img1, @img2} (extract ONLY the physical item; discard original background, hands, or captions).
- Spec sheet: {brand_and_model}; surface markings verbatim "{exact_print}" (or unmarked plain surface); form factor {silhouette}; scale {scale_anchor}; finish & palette {finish_palette}; moving parts {mechanism}; interaction {handling_mode}; quantity {unit_count}.
- Frame-to-frame invariants: {invariants joined by "; "}. Maintain identical silhouette, proportions, lettering, finish, and unit count throughout the clip.
```

---

## 三、蓝图 2：虚构人物定妆图与同场景造型锚定

### 1. 跨镜角色身份定妆图生成蓝图

**中文版**：
```text
[角色定妆资产]
- 构图：{口播头肩肖像：正前方清晰头肩构图，面部占据主视觉且锐利对焦，纯色中性背景 | 全身资产：正面自然站姿全身构图，面部清晰，中性均匀棚光，纯色背景}。
- 人物定位：年龄段 {age_band}；体型比例 {body_type}；穿搭类别 {attire_style}；精神气质 {vibe}；大致面部特征方向 {face_archetype}。
- 身份原创要求：构建一名全新虚构个体，拥有独立骨骼轮廓与五官特征，严禁复刻参考视频原有出镜者面孔。
- 媒介与质感：{medium_and_style}。{写实真人追加：采用纪实摄影级自然皮肤表现，保留与景别相称的细微毛孔、柔和肤色过渡、自然眼周唇部纹理及轻微面部不对称，高光阴影服从真实环境光，拒绝过度磨皮塑料感或夸张皱纹瑕疵。}
- 画面纯净度：单人出镜，无任何文字、拼贴边框或角标。
```

**English Version**:
```text
[CHARACTER IDENTITY SHEET]
- Framing: {Portrait: clean front head-and-shoulders framing, sharp facial focus, plain neutral backdrop | Full-body: full-length neutral stance, readable face, even studio lighting, plain backdrop}.
- Archetype profile: age range {age_band}; build {body_type}; attire category {attire_style}; demeanor {vibe}; general facial traits {face_archetype}.
- Originality rule: Design a brand-new fictional individual with distinct facial geometry; do NOT replicate any real creator from a reference video.
- Medium & texture: {medium_and_style}. {Photographic human: Authentic documentary skin texture with scale-appropriate micro-pores, natural tonal subtlety, subtle facial asymmetry, and physically grounded highlights—no airbrushed plastic sheen and no exaggerated blemishes.}
- Clean output: Single subject only; zero text, borders, watermarks, or multi-panel collages.
```

### 2. 同场景造型锁定蓝图（防止跨镜换衣换景）

**中文版**：
```text
[同场连贯锁定]
- 场景造型参考：{@img_scene} 定义本组镜头所处的同一拍摄场次（{scene_summary：简述服装、配饰、发型与室内布光环境}）。
- 优先级约定：人脸身份严格遵循角色身份图；服装、发型与背景环境严格遵循 {@img_scene}；{若含商品：商品外观严格遵循商品原图，不以场景图为准}。
- 镜头独立性：当前镜头的动作轨迹、机位景别、人物朝向与台词完全按本镜正文执行，不照搬 {@img_scene} 的静态姿势。
- 自然表演：保持随语句重音起伏的自然呼吸、不规则眨眼与微表情，避免机械循环点头或固定僵笑。
```

**English Version**:
```text
[SCENE CONTINUITY LOCK]
- Session anchor: {@img_scene} establishes the shared filming session ({scene_summary: wardrobe, accessories, hair, set lighting}).
- Priority hierarchy: Face identity follows the identity sheet; wardrobe, hair, and environment follow {@img_scene}; {if product present: product geometry and print follow the dedicated product photos}.
- Shot autonomy: Action, camera framing, posture, and dialogue follow this shot's script strictly—do not freeze into the pose of {@img_scene}.
- Natural acting: Organic, irregular blinks, subtle breath, and emphasis-driven micro-expressions; avoid static smiles or repetitive nodding.
```

---

## 四、蓝图 3：原生同步口播、画外音与干声隔离

### 1. 原生同步对白 / 混合画外音蓝图

**中文版**：
```text
[原生音画同步轨]
- 语种与方式：使用{语种，如“标准普通话 / 美式英语”}由视频模型现场同步生成最终人声，禁止二次配音替换。
- 分秒对白表（从 0.0s 计）：
  - 0.3s–2.4s | {speaker_id} [出镜对口型]：“{精确台词 1}”
  - 2.8s–5.0s | {speaker_id} [画外不出镜]：“{精确台词 2}”
- 静默与纯净约定：对白区间之外保持自然闭口倾听或动作，不新增未指定的台词或旁白；画面内不渲染任何字幕文字。
```

**English Version**:
```text
[NATIVE SYNC AUDIO TRACK]
- Language & capture: Native {language_name} speech recorded directly with picture as the final audio track (no post-dubbing replacement).
- Timed script (from 0.0s):
  - 0.3s–2.4s | {speaker_id} [on-camera lip-sync]: "{exact line 1}"
  - 2.8s–5.0s | {speaker_id} [off-camera voiceover]: "{exact line 2}"
- Discipline: Keep mouths naturally closed outside spoken windows; invent no extra lines or narration; render zero captions on screen.
```

### 2. 外挂独立配乐时的「纯干声」附加声明
- **中文**：`[音频分离] 本片段禁止生成任何背景音乐或配乐，仅输出清晰对白、动作音效与自然环境底噪；全片音乐将通过独立音轨后期混入。`
- **English**: `[AUDIO ISOLATION] Generate zero background music or score in this clip; output only clean speech, physical foley, and natural room tone. The soundtrack will be mixed separately.`

---

## 五、蓝图 4：纯代码动效渲染规格蓝图（直连模式 C）

用于把拆解出的代码动效镜头或新建 MG/科普镜头直接交给任意编码 Agent 实现：

```yaml
scene_id: S03_metric_reveal
canvas: { width: 1920, height: 1080, fps: 60 }
frame_window: { start_frame: 240, end_frame: 420 }   # 左闭右开 [240, 420) = 3.0s
stack: html5_canvas_2d                               # 可选: remotion | hyperframes | manim | threejs
palette: { bg: "#090f1d", surface: "#131e36", accent: "#38bdf8", text: "#f8fafc" }
layers:
  ambient: "慢速对角微光流（6 deg/s）+ 固定种子星尘微粒"
  primary: "3 张数据卡片自下向上滑入（expo.out，间距 60ms），核心数字滚轮递增至 98.4%"
  secondary: "卡片落位后滞后 0.08s 触发底部微光脉冲与轻投影收敛"
audio_cues:
  - { at_frame: 246, cue: "soft_whoosh", gain_db: -10 }
  - { at_frame: 268, cue: "crisp_tick",  gain_db: -8 }
determinism: "所有几何、粒子与颜色仅由 frame 整数索引纯函数计算，禁用 Math.random()"
```

---

## 六、蓝图 5：生成前总确认单与终验 `DELIVERY_QA.md` 模版

### 1. 计费生成前一次性确认单
```markdown
### 生产执行前总确认（确认后开始调用生成）
1. **模型与预算**：目标模型 `<model>`｜分辨率/画幅 `1080p / 9:16`｜预计生成 `X` 段（共 `Y` 秒）+ `Z` 张设定图｜基础估算 `A` + 返修预留 `B` = 上限 `C`。
2. **素材与推断事实核对**：
   - 实图合成镜头：`#2, #5`；参考图生成镜头：`#1, #3, #4`（商品原图已逐张确认无他人人脸）。
   - 非用户原话的推断信息：`<列出供用户一键核对或纠正>`。
   - 角色与同场安排：虚构主讲人 `host`，共 `1` 组同场定妆。
3. **待发送提示词全文**：（逐段列出将实际提交的提示词；英文模型并排附中文对照）。
```

### 2. 最终成片交付质检表（`DELIVERY_QA.md`）
```markdown
# 成片交付质量验收报告（DELIVERY_QA.md）

- **交付成片**：`final_master.mp4`（分辨率 / 帧率 / 时长 `Xs`，相对目标偏差 `±Z%`）
- **交付结论**：`PASS`（全部 6 项门禁通过） / `DRAFT_WITH_NOTES`（含以下客观局限并经用户确认）

| 门禁项 | 实测结果 | 备注与证据 |
|---|---|---|
| 1. 口播转写与唇动 | 通过 / 偏差说明 | 匹配度 `XX%`，无漏句/半词硬切 |
| 2. 总时长控制 | 通过 / 偏差说明 | 目标 `Ys`，实测 `Xs`（`±Z%`） |
| 3. 商品 8 维目视比对 | 通过 / 不适用 | 原图与首中尾帧及成片帧核对记录 |
| 4. 同场连贯与小窗放大 | 通过 / 不适用 | 各场次服化道一致；画中画头肩完整 |
| 5. 切口、转场与字幕 | 通过 / 偏差说明 | 正常播速视听复核通过；字幕字高 `≥2%` |
| 6. 客观未解项与局限 | 已如实披露 | 列出 `unverified_gaps` 或替代策略（如无抠像改置旁侧） |
```
