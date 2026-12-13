# Motion（短动画）

[English](motion.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Motion** 用于制作短动画影片——原理科普、产品宣传片、发布短片、界面演示、片头片尾与动图 GIF。每个场景都是按时间 `t` 纯函数绘制的 HTML/CSS/JavaScript 代码，画在有光有层次的绘制布景上，以小型 JSON 文档（`db/`）保存在本地，可在网页中即时播放、手改并逐帧导出为视频。一部影片可以有多个版本，也可以按多种画幅播放。

> **什么时候不用 Motion：** 如果需要演讲者手动翻页控制节奏，请用 [Slides](slides.zh-CN.md)；如果只需要静态视觉海报或界面，请用 [Design](design.zh-CN.md)。

## 默认界面

宽屏下，播放按钮在画面上方，场景名称在下方。打开 **Properties** 可以改名称、时长和速度，点击评论按钮可以在画面上标注。**Export** 默认导出整部影片，格式为 MP4 或 GIF。

下面也介绍了默认关闭的可选工具，包括页面与版本对比、画幅切换、图层、额外轨道、录制、分镜和本地音乐识别。没有开启这些工具时，播放器仍然读取已保存的影片内容。宿主的版本历史独立于这些选项。

如需试用，在浏览器的 `open-artifacts.video.flags` 本地存储项中设置所需的布尔值，再刷新页面。例如 `{"versions":true,"pages":true}` 只开启版本和页面管理。删除该项即可恢复默认设置。

## 核心功能

- **按时间确定性渲染的场景**：每个场景（`modules/scene-<id>.js`）都是关于时间 `t` 的纯函数，既支持浏览器丝滑拖拽进度条，也保证逐帧导出视频完全一致。
- **先粗剪、再实时精修**：先写出粗剪（`stage: "rough"`）并立即打开播放器，让你边看分镜预览，边看 Agent 实时补齐画面、动效、配乐和精修。整片完成后，Agent 会把每个场景截静帧看一遍，修好发现的问题再交给你。Agent 在场景还没全部画好时停下，**Continue** 会让它接着做，并写明还剩哪些场景；有场景没能加载的，还会写明出了什么错、在什么时候、在哪个文件的第几行。
- **绘制布景与可改的分镜计划**：每个场景分层绘制布景，有主光、纵深和天气；物件按共享的计划（`W.plan`）运动，之后改镜头或某个物件的时间只是改一小段数据。
- **场景转场**：每个场景可以淡入、推入、擦入或圆形展开进场（`scenes.json` 里的 `"enter"`），在页面上也能改。
- **快剪集锦与宣传卡**：要一支快剪集锦（sizzle reel），Agent 会用一套共用的绘制工具（`kit.motifs`：段落、手绘标记、段与段之间的衔接、Logo）剪成一段段快节奏的小节；要一支宣传片（hype video），其中一张卡可以是一张印刷海报（`FX.poster`），镜头再钻进海报里。Agent 用静帧检查集锦时，还会读每一刻画面怎么用：字没来得及读完就消失、被挡住或跑出画面，产品界面在边缘被切掉，都会提醒。
- **把录屏重建成可编辑的图层**：让 Agent 重建一段录屏，它会先量一遍（`open-artifacts measure`，需要 ffmpeg）：按多大尺寸搭、指针走过的路径、每处变化的时间、滚动拼成的一张长图，以及每屏的方框和每行字的字号、粗细和颜色。搭出来的影片照录屏的动作播放，每个字都能改；`open-artifacts measure-compare` 再拿它的全尺寸静帧和录屏逐行、逐框对照。
- **代码合成配乐与带字幕旁白**：通过 `modules/score.js` 合成背景音乐与音效，通过 `modules/narration.js` 与音频素材加入带同步字幕的旁白，也可以直接播放视频片段自己的原声（采访、演讲），逐句配字幕，不用手动剪音频。
- **手调动效。** 在 **Tweaks** 里调整单个场景或整部影片。除了内置调节项，每个场景还可以有自己的滑杆、开关和选项。加上关键帧，参数就能随播放时间变化。
- **让画里的角色动起来。** 场景工具可以安排人物和动物的姿势、设置镜头、串联动作，加上拖动播放头时也能对准时刻的特效。可以请 Agent 画可编辑的角色，或做一版动作更舒缓的影片。
- **在时间轴上剪辑。** 放大后可以裁剪、拆分、重排或隐藏场景。下方各行显示标题、字幕、转场、叠加素材、配乐和音效。评论可以指向一行上的某个时刻。
- **从空白页开始**：空白页上，画面下方的 **Add title**、**Add shape** 或 **Add video** 会先建一部 16:9、只有一个场景的影片，再把东西放进去；影片出来之前，一块黑色画框里显示要加的形状，或者一个已经可以打字的标题。建片和添加是同一步撤销（*Add scene*）。影片还在做的时候，还没画出来的场景卡片铺着影片自己的配色（场景还没写时颜色很淡、带虚线框），第一批静帧出来时渐渐显出。
- **你自己的照片、视频、录制和字幕**：在页面上把照片或视频加成一个场景，把屏幕或摄像头录成一个新场景，在影片播放时录下自己的配音，直接在画面上改字幕，或导入 SRT、VTT 字幕文件。
- **页面、版本和画幅。** 可以为不同观众分别建一页，把面向同一批观众的几个剪辑版本放在一起。每个版本有自己的场景、配乐、旁白和关键帧。给一个版本加上竖屏、正方形或人像画幅，同一部影片就可以适应不同屏幕。
- **版本历史**　宿主保留历史时，点顶栏的「版本历史」，独立页面则从 **More** 打开。可查看改动的文件，静音预览早先保存的影片，当前影片保持不变。宿主允许时，所有者和编辑者可以恢复整部影片或单个文件。恢复会新增一条记录，保留恢复前的版本。
- **撤销 Agent 这一轮的改动**：Agent 做完后，页面会提供一键撤销它刚才的全部改动。
- **设计系统与真实产品素材**：支持安装 [Design System](design-system.zh-CN.md)，或上传真实的 Logo、图标、字体、产品界面截图和视频/音频片段，以及在自己的画布上播放的矢量动画文件（带 `layers` 的 JSON）。
- **频闪安全检测与视觉自检**：内置 Rust/WASM 频闪检测确保每秒闪烁/切换不超过 3 次；Agent 还可用无头 Chromium 运行 `stills` 截取任意时间点的静帧逐场检查画面；一次截多个时间点的 `stills` 还会花几秒扫一遍整片的频闪，报出最早闪得太快的位置。
- **时间点与画面位置评论**：可将评论钉在某一秒或画面中的具体坐标点，点击 **Send to agent** 交由 Agent 精准修改。
- **在画面上画**：评论模式下在画面上圈一圈、框一下、画个箭头或划掉，评论就开在那里；Agent 读到的是你画了什么（"drawing: oval at 74% across, 55% down"）。评论框打开之前按 ⌘Z / Ctrl+Z 撤掉最后一笔，Esc 丢掉这幅画，按住 Alt 拖动照旧是框选一块区域。在别的版本或画幅比例里留的评论只在那里显示，打开它会切换过去。
- **导出单个场景或整部影片。** 可以存成 MP4、无声循环 GIF 或带透明通道的 MOV。整个剪辑版本还可以存成独立 HTML 播放器或可编辑的源码 ZIP。字幕可单独下载，ZIP 中包含 SRT 文件。

## 用户怎么用

### 创建短动画
```text
/open-artifacts motion 为我们的开源 CLI 工具做一段 20 秒的发布宣传动画
/open-artifacts motion 做一段 30 秒的动画科普，讲清 DNS 解析是如何工作的
/open-artifacts motion 用 Acme 设计系统做一段 10 秒循环播放的宣传 GIF
```

### 播放、手改与导出
- **找到工具。** 左上角控制播放，右上角可以导出或切换全屏。画面下方按顺序显示场景名和时长，编辑工具在时间轴下面。窗口较窄或进入全屏时，播放和操作按钮合到下方。
- **观看与拖拽。** 随时播放或暂停、拖动播放头、开关字幕与声音，从粗剪阶段就能看到每个场景的进展。
- **直接手改**：点击画面文字直接改写，切换配色方案和字体，拖拽调整单个场景时长，换转场，加标题或形状，或点选单个元素微调样式。
- **设置两个关键帧。** 打开属性面板中的 **Tweaks**，选一个场景和带菱形按钮的滑杆。记下第一个值，把播放头向后移，再设置一个值不同的关键帧。往回拖就能看到中间的变化。拖动时间轴上的菱形可以改变时刻。焦点在菱形上时，方向键切换关键帧，**Shift+左右键** 每次移动 0.1 秒，**Delete** 删除。重置单项可以恢复制作时的设置。
- **复用一个场景。** 从场景菜单选 **Copy scene**，在这部影片或另一部可编辑影片里打开目标场景的菜单，选 **Paste scene after**。浏览器提示时允许使用剪贴板。用 **Remove pasted scene** 可以移除粘贴的副本。在原处复制可选 **Duplicate scene**。拆分后试听接缝，需要时可以把隐藏的场景放回剪辑。
- **查找文字。** 按 **Cmd/Ctrl+F** 依次查看匹配项。替换前先核对可编辑的文字。改画面上的字不会改变录音。
- **给一行文字换字体**：在 Layers 里选中一行文字，**Text styles** 里有一行 **Font**；文字上方样式条的 **Custom** 里也有。**In this animation** 列出这行文字原来的字体（**Original**）和影片里的其他字体，每个都注明它用在哪些文字上；**All fonts** 按名字列出内置字体和 Google Fonts 字体族。一部影片的各行文字最多换成八种字体，影片最多加载四个 Google Fonts 字体族：超出任一上限的选项是灰的，并说明原因。没能加载的字体族显示为 "(couldn’t load)"，这行文字仍用原来的字体。影片自带字体文件，或者用到了内置字体没有的字符时，这一行不可用，提示让 agent 去改。
- **文字上方的样式条**：全屏时点画面上的文字，文字上方出现一条样式条。样式胶囊写着这行文字用的字号名。影片的 `base.css` 定了文字字号时（`line` 类、`sub` 类，以及文字用到的、在它们上下的类），**Styles** 把它们列成 **Small**、**Body**、**Large**、**Extra large**、**Huge**，选一个，这行文字的字号、字重和间距就换成它的。**Custom** 里是各个字段；字号框的下拉箭头打开 **Common sizes**。⌘⇧. / ⌘⇧,（其他系统用 Ctrl）把字号调大或调小一档；在文字里打字时 ⌘⇧L、E、R 设对齐。
- **速度与缩略图**：**More (⋯) → Playback speed** 让影片在你这个标签页里以 0.5× 到 2× 播放，不是正常速度时播放条上的时间后面会标出速度；也可以在影片里写好整部片子快放或慢放，导出也一样（`scenes.json` 的 `"speed"`）。**More → Set as thumbnail** 把播放头所在的这一帧设为影片在作品库里的图；选过之后菜单显示 **Thumbnail** 和那一帧的时间，里面有 **Use this frame** 和 **Use original**（回到第一帧）。
- **审看**：**More → Review tools** 里有 **Copy link to this moment**（⌥⌘L / Ctrl+Alt+L；打开链接时影片停在那一帧）、**Save this frame**（存成 PNG，文件名是影片名加这一帧的时间码）、**Show timecode**（播放条上的时间显示到帧）和 **Show safe zones**（9:16 短视频、方形或 4:5 的作品格、电视画面各自要留空的区域）。**J** 往回一秒，**K** 暂停，**L** 播放，播放中每按一次就更快（1.5×、2×），停下后恢复。在评论模式下按 **R** 标出一段，再按 **Loop**，影片就反复播这一段（打开着的、至少一秒长的区间评论也可以），播放头离开这一段就停止循环。
- **Watch**：操作条最后的眼睛按钮把编辑工具（Properties、浮动工具条、版本条、图层框）都藏起来，看到的就是成片的样子；**Edit** 把它们放回来。标签页记得上次是哪一种，以 `#watch` 结尾的链接也会这样打开影片。
- **Storyboard**：操作条最前面的网格按钮（操作条在底部时在 **More** 里）把每个场景排成一格，各有一张画面、编号、名字和时长，播放头所在的场景带框。点一个场景或用方向键走到它，影片就跳过去；再点一次或按 **Enter** 回到影片的那里；**Escape** 关掉。按章节分段的影片没有这个按钮；全屏和评论模式下它先让开，打开版本网格会关掉它。
- **录制场景**：浏览器允许时，画面下方的添加按钮（以及空白页）里有 **Record**：选你的屏幕（摄像头画面显示成角落里的一个圆，录完可以拖动、调大小或隐藏），或者只用摄像头，说完按 **Stop recording**。录下的内容变成一个场景，你说的话成为字幕；场景菜单里有 **Record after this scene**，**Remove recording** 可以把它再拿掉。
- **录配音**：同一个菜单里的 **Record voiceover**（或 **Record voiceover with camera**）从播放头所在场景的开头起静音播放影片，你边看边说；画面上会随时显示 Agent 要说的台词（没有台词时显示场景名）。录好的一段铺在它经过的各个场景上；第一段会把 Agent 的声音在你说话的地方静音，提示里的 **Unmute** 可以恢复。时间轴开头的按钮可以把你录的声音或 Agent 的声音静音，一段录音的卡片里有同样的开关和 **Record again**，带摄像头的录音在暂停的画面上可以拖动脸的圆。被新录音盖掉的部分会在文件里变成静音。
- **照稿录音。** 在场景菜单选 **Edit script**，把分段稿件粘贴到连续的空场景里。台词读不完就延长场景。点 **Narrate this scene** 录制时可跟着提词读。录坏了可以重录，字幕也能单独校正。浏览器需要获得所选设备的使用权限。暂时无法录制时，可以保存台词，稍后再加录音。
- **单独一行的视频**：视频场景的菜单里有 **Move to its own row**（也可以把它的卡片拖到场景条下面）：场景离开场景条，它的视频铺在原来跟在它后面的那个场景上，音量、适配方式、字幕、描述和标题都跟着过去。配乐按这个场景的开始时间排的，它就留在场景条里。铺上去的视频的卡片列出它的字幕，有 **Edit captions**（或 **Add captions**）和给读屏用的 **Description**；录下的配音的卡片也能这样改它说的话，两者都会出现在 **Captions** 和 **Read as text** 里。撤销会把场景放回去。
- **音乐和音效行**：时间轴下方的 **Music** 行和 **Sound effects** 行用波形显示配乐的两部分。点一行打开它的卡片：**Volume**（音量）、**Remove** / **Restore**（去掉或恢复），音乐还有 **New variations**，请 Agent 在同一剪辑上再写两版音乐（最多 9 版）。在 **Variation** 里挑一版播放，垃圾桶按钮删掉当前这一版。右键有 **Mute**、**Properties** 和 **Remove**，按 Delete 去掉这一部分并给出 **Undo** 提示。这些选择存进 `laid.json`，预览和导出都照它播放。
- **导入声音。** 在 Media 里用 **Import sound** 导入音频，放到时间轴上调整时刻和音量。还可以在音效行试听、移动单个音效、调音高或换成别的声音。
- **检查视频里的音乐。** 开启音乐识别后，编辑器会在本机检查视频声音中是否有音乐。试听标出的片段，选择静音，或在确认有使用权后点 **I have the rights**。以后可以重新选择。检测可能漏掉音乐，也可能把人声当作音乐。
- **Media**：侧栏的 **Media** 标签列出影片里的视频、图片、录制和配音，每个都有一张静帧，并写明用在哪里（**Scene 3**、**At 0:12**、**Used 2 times**、**Not used**）；点一下跳到它下一次出现的地方，**Add at playhead** 把它铺在影片里播放头所在的位置。
- **视频留在本机。** 在 **Add video** 里选 **Keep on this computer**。原件搬家或改名后，打开 **Local videos → Find files**，编辑器按文件内容重新匹配。浏览器支持 **Find folder** 时，每部影片最多记住三个目录，向下查找三层子目录。如果原件暂时缺失，编辑器会在五秒后用现有权限再查一次。可以断开文件或重新授权。浏览器无法记住权限时，下次打开再选一次文件。
- **选择要分享的片段。** 原件留在本机。允许为实际用到的片段生成小副本后，其他人才能播放。发链接前先查看进度和已分享的片段，也可以停止分享这些副本。导出独立网页或源码 ZIP 时，每段本地视频都需要已有副本。要用原画质导出视频，请先连好原件。
- **核对素材来源。** Media 中的 **Context** 列出影片参考的文件、链接、设计系统或其他作品。打开某项的菜单，可以请 Agent 多用一些，或停止使用这项材料。
- **Properties**：场景菜单 → **Properties** 打开这个场景的面板，焦点落在 **Length** 上；面板的各节可以折叠，隐藏的场景也是一节。窗口窄时，面板从底部升起，成为一张可以拖动把手调高低的面板，并且停在手机屏幕键盘的上方。⌘\ / Ctrl+\ 收起面板、再按打开；在影片旁边有自己侧栏的应用里（Open Artifacts Desktop），这一下也把那个侧栏收起，再按一次放回它收起的东西。
- **不再显示的改动**：Agent 改过一个场景之后，你手动做的颜色、大小等 Appearance 改动如果在那里已经落不到任何东西上，会有提示告诉你，方便重新做一遍。手动设的颜色在换调色板时跟着调色板走。
- **录音片段和其他声音**：录下的片段说话时，铺在它周围的视频声音会压低；同一时刻后录的片段优先，同一次录音里前后相接的片段当作一段播放。
- **时间轴显示行时添加**：时间轴显示叠放内容的行时，你添加的视频或照片会放在播放头处单独的一行；一次添加多个，就从播放头开始一个接一个排下去（全是照片、又会超出片尾时，整体往前挪，让最后一张和影片同时结束）。这时录下的内容也这样放：屏幕一行，摄像头的圆形画面另一行；为它输入的文字会按录音里听到的说话来对时间。行上只有一种纯色的视频画成带描边的平条。
- **编辑叠加的素材**：在时间线的行上按一下视频、照片或形状，**Properties** 面板就整个变成它（标题写 *Row 1 of 3*，下面是名字；Back 或 Esc 回到场景），里面是 **Timing**、**Frame**（直线和箭头是 **Ends**）、形状的 **Appearance**（颜色、Filled 或 Outlined、以像素计的粗细和圆角、不透明度）、视频的 **Audio**。行上方弹出的卡片放它的操作：**Bring to front**、**Send to back**、**Move up / down a row**、**Edit in panel**、字幕、**Edit on picture**、隐藏或锁定时的 **Show** / **Unlock**，以及 **Delete**。在画面上选中它只显示选框，面板开着时面板就变成它。窗口窄到放不下面板时，卡片里连字段也有。声音的行在面板里打开，标题是 *Separate sound* 或 *Recorded voice*。没起名的按类型加序号叫（*Rectangle 2*、*Video 1*）；行上的条显示这个名字，隐藏、锁定、静音时前面有图标，放不了时带 *Not playing*，拖动时带时间。
- **Add shape**：按钮把形状以列表打开（上次选的那个有标记），下面还有放到画面上的照片和视频；列表打开时按 **R**、**O**、**L**、**Shift+L** 选一个。
- **在画面上**：选中的图层（文字除外）在场景定稿后，上方显示它最多三种颜色的色块，点开就是取色器；**Appearance** 标题后面写着这个图层是什么。拖动录制的人像圆圈时会吸附到画面边缘、中线和画面上的其他东西（按住 ⌘ / Ctrl 不吸附）；它的 **Resize the face** 手柄在朝向画面中心的那个角，向远离近边的方向放大。
- **试配色**：影片暂停时，把指针停在 **Theme** 下的某个配色上，画面上就叠出播放头这一帧换成这套配色的样子，指针移开就消失（画了人物或动物的影片不试）。
- **What's said**：视频场景的文字在 Properties 里有单独的 **What's said** 一节，改了会作为字幕铺满这段视频。版本格在静帧出来之前用各自的配色铺底；文字颜色显示成一个用该颜色写的 "A"，一个图层上颜色不一时显示成对半分的色块。
- **Read as text**：**More → Read as text** 按场景列出开始时间、名字和描述（描述写于场景被裁短之前的会注明）、铺在上面的视频和图片画的是什么、画面上的文字、说了什么、听到什么。**Save text** 把同样的内容存成 `.txt` 文件，开头是影片标题和时长。
- **整理不同剪辑。** 打开 **Pages**，新建、重命名页面或拖动排序。对某个版本点 **Move to page** 可以换组。用 **Copy link to page** 让别人直接打开这一组。删除一页会连同页里的版本一起删除，确认前先核对。还可以从版本条复制版本、请 Agent 再做几版或加一种画幅。
- **按时间点/画面位置留评论**：暂停在任意帧，在时间点或具体元素上钉一条评论（如“这里入场放慢半秒，主标题字号再大一点”），点击 **Send to agent**。
- **导出**：用 **Export** 保存 MP4 或 GIF。启用额外格式后，还能选择 MOV、独立 HTML 播放器或源码 ZIP。MP4 和 MOV 的声音在画帧的同时渲染；帧先画完时，对话框会显示声音渲染到了多少。点 **Cancel** 两者一起停下。
- **选范围和字幕。** 导出视频或 GIF 时，选 **Entire film** 或单个场景。单个场景从零秒起算。字幕可以直接画在画面上或关闭。MP4 还可以选 **Optional**，由兼容的播放器切换字幕。**Save subtitles** 遵循相同的时间范围。独立播放器可以展开文字稿。
- **保存大文件。** 导出窗口会估算时间和文件大小，显示渲染速度。浏览器支持时可以把 MP4 直接写入文件，设备性能允许时可选到 2160p。需要可开关的字幕轨时，使用普通下载。MOV 优先把临时帧放在浏览器的私有存储空间，不可用时改用内存。长片导出前请检查可用空间。临时帧会在保存后清理，中断时下次打开编辑器再清理。

### 导入影片的源码 ZIP

在 **Share → Export** 中选 **Code**，把当前剪辑存成源码 ZIP。把文件交给 Agent 导入，或运行下面的命令。

```bash
open-artifacts import ~/Downloads/launch.zip                     # 放进你的 Open Artifacts 文件夹
open-artifacts import ~/Downloads/launch.zip --folder ./launch   # 放进你指定的文件夹
```

在 Open Artifacts Desktop 里，**文件 > 导入…**也能导入它。

- 导入会在本机新建一部 Motion 影片。文件夹按压缩包里的目录命名，标题取自 `film.json` 或 `film/meta.json`。
- 保留的：成片脚本（`cut.js`，或 `film/script.js`）、`modules/` 里的每个模块（一个文档放不下的大模块，按影片存储的方式拆开），以及 `assets/` 里的图片、字体、视频片段和声音，它们会变成影片的上传素材。
- 不提示就略过的，因为导出时会重新生成：说明文件、`index.html`、`transcript.txt`、`score.mid`（配乐就是 `modules/score.js`）和 `fonts/`（播放器有自己的字体，页面会重新获取影片用到的 Google Fonts 字体）。
- 其他文件也会略过，并列在答复的 `notes` 里：`open-artifacts import` 会把它们打印出来，Desktop 的“导入…”不会显示。
- 不恢复素材尺寸和备注。若素材是已分享的视频片段，导入时会读 `film.json` 中的 `previews`，把起点和时长存入新视频的 `excerpt`，使画面和声音仍能对齐。ZIP 不包含原目录的访问权限。
- 不能存成影片的 ZIP 会被拒绝，并写明是哪个 ZIP、哪个文件，什么都不会写下。比如 `film.json` 或 `film/meta.json` 里没有标题、模块或素材的文件名结尾影片不认识、文本不是 UTF-8、模块拆开后还是太大。导入时 ZIP 里的任何东西都不会运行。
- 重新打开导入的影片核对剪辑。ZIP 保留已生效的修改，略过隐藏的叠加内容和只有它们用到的文件。影片时间取导出时刻。

## Agent 怎么用

- **类型 ID**：`motion`（`type_url: "open-artifacts://type/motion"`）
- **存储结构**：实时 JSON 文档库，位于 `<root>/db/`：
  - `db/film/meta.json` — `{"v": 1, "title", "updatedAt"}`（在 Edit details 里给影片改名，标题也写到这里）
  - `db/film/cover.json` — `{"v": 1, "scene", "at"}`：选作缩略图的那一帧（在那个场景里的秒数），由页面写入
  - `db/film/script.json` — `{"code": "window.CUT = kit.scenes();"}`（首批次最后写入）
  - `db/modules/scenes.json.json` — 场景列表与转场、阶段（`"rough"` → `"final"`）、画幅尺寸、帧率、配色板与字体、`"prompt": "2"`、其他画幅（`"ratios"`）
  - 场景的 `controls` 可以声明范围、选项和开关。场景里使用 `kit.control` 读取。修改时保留字段 ID 和缓动方式，已有关键帧才能继续生效。见[控件指南](../../artifact-types/motion/reference/controls.md)。
  - `db/modules/base.css.json`、`shared.js.json`（分镜计划；runner 由播放器提供）、`shared-<n>-<名字>.js.json`（kit 和各场景共用的绘制）、`scene-<id>.js.json`、`score.js.json`、`narration.js.json`
  - `db/versions/`、`db/version-modules/`、`db/version-edits/` — 影片的其他版本。保留每个分组版本的 `page` 对象。第一页的名字取自 `film/first.page`。
  - `db/assets/<name>.json` — 上传的图片、字体、视频/音频素材和动画文件（`/_blob/<id>`）
  - 页面维护 `retyped.json`、`recolored.json`、`refaced.json`、`fetched-fonts.json`、`recut.json`、`retouched.json`、`laid.json`、`hand-titles.json`、`tuned.json` 和 `clip-music.json`。Agent 修改影片前应先读取这些记录，只有编辑器可以写入。
  - `modules/take-words.json` 用于交付用户要求的分场景台词或录音字幕。编辑器读取后把结果存到 `laid.json`。见[旁白指南](../../artifact-types/motion/reference/voice.md)。
  - 更新 `sources/list` 前先检查 `sources/on`。页面在视图上下文中列出可用功能，也会处理临时的 `look/` 请求。见[素材来源](../../artifact-types/motion/reference/their-work.md)和[画面检查](../../artifact-types/motion/reference/look.md)。
- **限制**：1–24 个场景；片长最多 36000 秒（10 小时）；单文档不超过 200 KiB（超大模块拆分为 `<name>~1`…`~99`）；最多 500 个模块（总计 16 MiB）、96 个素材；单批最多 50 条写入 / 1 MB。
- **导入源码 ZIP** 用 `open-artifacts import <file.zip> [--folder <dir>]`。守护进程新建 Motion 作品，答复的 `notes` 列出略过的文件。`Artifact import` 只接受链接。见[导入影片的源码 ZIP](#导入影片的源码-zip)。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/motion/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/motion", title, open: "after_first_write"}` | `open-artifacts open <root> --type motion --title "<标题>" --json` |
| 读取文档库 | `ArtifactData {action: "list" \| "get", url, ...}` | `open-artifacts read-db <root> [path] [--text]` |
| 写入 / 批处理 | `ArtifactData {action: "batch" \| "set" \| "update" \| "str_replace", url, ...}` | `open-artifacts write-db <root> '<writes>'`（支持 `{"$file":"..."}`） |
| 上传媒体/配音 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}` | `open-artifacts upload <root> <file>... [--name N]` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| 截帧查看 | `Artifact {action: "call", url, name: "snapshot"}`（页面当前画面） | `open-artifacts stills <root> --at <t1,t2,...> [--scale n]` |
| 量录屏以便重建 | 类型自带的 CLI（需要 shell） | `open-artifacts measure <video> <folder> [--from s] [--to s]` |
| 拿重建的静帧对照录屏 | 类型自带的 CLI（需要 shell） | `open-artifacts measure-compare <folder> <still.png> <second> [--box x,y,w,h]` |
| 把旧影片升到当前格式 | `Artifact {action: "call", url, name: "upgrade"}` | `open-artifacts upgrade <root> [--dry-run] [--json]` |
| 标记等待用户回复 | `Artifact {action: "call", url, name: "asking"}` | `open-artifacts asking <root> [--done]` |
| 查看当前时间/场景/版本 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Agent 关键规则
1. **粗剪即展示**：先一次写入 `film/meta`、`modules/scenes.json`（`"stage": "rough"`、`"prompt": "2"`）、`modules/base.css` 和 `film/script` 并立即展示页面，再继续绘制世界、各场景和配乐，让用户实时看到进度。
2. **保留用户的修改。** 编辑改过的影片前先读[手调记录](../../artifact-types/motion/reference/by-hand.md)。按照[本地视频](../../artifact-types/motion/reference/local-footage.md)识别设备上的素材。浏览器取得的目录权限不会授予 Agent。
3. 在影片页面已打开且你要向用户提问等待答复时，先调用 `asking`，让页面显示“Waiting for you”。
4. **安全与真实性**：单个场景不少于 1 秒，画面闪烁/切换不超过每秒 3 次，禁止虚假倒计时或外部 URL；完成后务必运行 `check`，再用 `stills`（或 `snapshot`）把整片看一遍并修好发现的问题。
5. **旧影片**：`scenes.json` 里没有 `"prompt": "2"` 的影片，第一次改之前先运行一次 `upgrade`。
6. **检查目标版本。** 用 `stills --version <id>` 结合目标画幅检查。需要在所有者的浏览器中渲染时，按[导出指南](../../artifact-types/motion/reference/exports.md#rendering-from-an-owner-page)设定范围和字节上限，核对任务状态。

完整 `kit` API、粗剪/定稿/看片指南、绘制布景、配乐合成、旁白、多版本、多画幅与科普影片规范见 [artifact-types/motion/SKILL.md](../../artifact-types/motion/SKILL.md) 及 `artifact-types/motion/reference/`。
