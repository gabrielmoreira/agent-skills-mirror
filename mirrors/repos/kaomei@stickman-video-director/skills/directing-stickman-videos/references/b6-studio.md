# B6 · Studio 62 三维手绘动画

新故事从这里开始。用 C++ 场景、WebGPU 着色和 Python 逐帧渲染。保留手绘环境、圆头短衣身、细长四肢、立体投影和有节奏的远近景切换。画幅未确定时先确认用途。按选定画幅原生排镜，横竖各一份外部工程。无需 Blender。旧工程以 project.json 的 renderer 为准，继续用[旧工作流](b6-dynamic-meme.md)。旧版独立的 doctor、init、workflow、style-check、caption-check 加 --engine legacy。V44、外部生图和 Puppet 只用于那条路线。

## 看样片再排新故事

用 style-check 返回的时间点看前后动作，再原速带声看完整段。三条为竖屏参考，横屏只借画法、人物比例、节奏与空间关系。所有素材和文件路径相对本 Skill。

- [园丁](../assets/b6/studio/reference/rock.mp4) 看全身轮廓、脚下承重、手与受力点、动作停顿和回弹。
- [灯塔](../assets/b6/studio/reference/beam.mp4) 看视线先行、远近景深、光和海面运动、切镜前后物体方位。
- [拉链](../assets/b6/studio/reference/zip.mp4) 看微观结构与大场景怎么接，镜头在揭示新信息时才改变尺度。

从新文案提炼起因、动作目标、阻碍、反应与结果。分镜逐项写清动作主体、接触物、视线、相机目标和结果。至少安排一个能看清脚底和环境的全身远景。横屏先做左右调度，给运动方向留空间。切近景前让观众知道在看哪里。让跟随物带出空间转场，近景掠过、主体落位、背景停稳要有先后。推拉要改变空间关系，避免只缩放平面。用布景和道具改变场所，禁止套演样片剧情。保留反应时间，最后停到能读懂结果。

### 运镜基准与排练

只用上面三片校准运镜、节奏和表演。下面的 race、echo、wish 用于学习工具调用。参考秒数用于找动作，不是新稿时间表。

| 参考 | 原速观察区间 | 换故事时怎么设计 |
| --- | --- | --- |
| 园丁 | 5.4–9 秒、14.3–21.9 秒 | 先看清支点、脚和受力方向。用短促近景交代接触，压下去再给回弹。揭晓时沿动作方向钻到意外结果，再退回全景读反应。 |
| 灯塔 | 3–11.5 秒 | 先让视线指出去向，沿物体上升，转到俯视打开内部，再追光回远处。运动中让前景掠过、中景接住、远景最后停。 |
| 拉链 | 7–17 秒 | 从手边的实物找到微观入口，换角度进入结构，逐次交代传力顺序，再用同一形状或方向接回全身。 |

分镜先写每个关键动作的「起点、跟谁、经过哪一层、在哪一帧接触、停下后看见什么」。在第一轮构图就排好一段跨纵深追踪和一次尺度揭示。根据故事选合适的方法，无需把三种情节塞进每条片。横屏用斜向纵深和前景遮挡接左右调度，竖屏用高低落差、上下层和前后景接力。人物特写后回到可读全身，检查正反方向。不要用固定镜数或全片匀速缩放凑节奏。

用真实配音和音效定位拍点。动作开始可略领先重音，接触对准声音，运动最快时有明确去向，抵达后减速让观众读结果。复现一次失败时改变下一次的观察位置、动作力度和结果。留白段必须有值得等的表演、声音线索或新发现。反应已读完就交给下个动作。不要为了消除提示而抖动相机、加无意义切镜或给原声拉速。

在外部源码用 stage.travel 设不等距标记，原生生成 aim、span、distance、azimuth、elevation。每行依次为绝对秒、目标 XYZ、横向视野宽度、相机距离、方位与俯仰弧度。follow 可接物体共享轨迹，此时 XYZ 为世界坐标偏移。横竖各按原生构图取值。

```python
from stage import travel
# s 是已布景的 Stage，subject 是已登记的运动轨迹。按当前镜头重定时间和位置。
s.shot(0, "跟随道具越过前景，落地回弹后看清接触面", **travel(
    (0, [0, 0, .3], 4.6, 6.4, -.36, .18),
    (.82, [.21, 0, 0], 2.1, 3.4, .12, .52),
    (1.04, [0, 0, .02], 1.28, 2.5, .22, .36),
    (1.32, [0, 0, .1], 1.65, 2.9, .25, .3), follow=subject))
s.mark(.82, 1.04, 1.32)
```

preflight 与 preview 返回 motion。把 probe_seconds 与原有切点、接触点和落位帧合并抽查。held-frame 提醒镜内连续低运动，repeated-frontality 提醒相邻弱运动，same-axis-push 提醒连续在同一轴线上缓推，check-depth-and-zoom-only 提醒缺空间变化。脚本逐帧解析轨迹，不推断人物表演、实际可见范围或故事好坏。先调整无动机的段落。保留有意静镜时，在 review-pack 的 motion_windows 逐项记录原速看到的动作及停顿理由。没有提示也要看全片，检查跟拍是否丢主体、运动方向是否反转、接触有无遮挡、字幕是否挡住落点。不要在未看片时填通过。

## 入口

在 Skill 根目录运行。DIR 换成全新的外部目录。用 workflow 输出的实际参数表，尖括号须替换。普通项目用 init，明确模拟新用户时用 simulate 替换 init。

```sh
node scripts/autopilot.mjs doctor --style B6
node scripts/autopilot.mjs style-check --style B6 --ratio 16:9
node scripts/autopilot.mjs init DIR --style B6 --ratio 16:9
node scripts/autopilot.mjs workflow --style B6 --ratio 16:9 --project DIR
```

```sh
node scripts/autopilot.mjs simulate DIR --style B6 --ratio 16:9 --script STORY.txt
```

依赖 Node、带 libx264 的 FFmpeg、ffprobe、Python 3.12、可用的 WebGPU 适配器和[固定库版本](../assets/b6/studio/requirements.txt)。本地自动检测 ~/.local/share/directing-stickman-videos/b6/venv，或指定 B6_PYTHON。首次制作由代理运行[按需安装](b-setup.md) `node scripts/autopilot.mjs setup --style B6 --install`，通过 doctor 再做抽帧。已在 Apple Silicon Metal 测试。Windows x64 和 Linux x64 的库已编译，仍需目标机验证。缺库、权限或显卡时说明具体情况，保持原工程，禁止静默降级或把旧片当新片。不要在项目包内改引擎、替换清单或写产物。

## 先用内置工具排镜

普通用户只需给故事和画幅。Agent 在上述 B6 Python 环境中运行下列命令，`python` 指该环境的解释器。新故事优先用 `tools`，导出到独立的新源码目录，工程 DIR 仍走上面的 init 或 simulate。目录名有空格要加引号。

```sh
python -IB scripts/b6_author/kit.py tools NEW_SOURCE_DIR
```

- [舞台和相机](../scripts/b6_author/stage.py) 用秒和世界坐标编排，`key` 平滑插值，`lin` 匀速，`hold` 逐级切换。用 `track` 注册唯一名称，手和道具共用返回值，`move` 只加局部偏移。物体组按镜头保存，`clear()` 换组后轨迹仍在，切换场地时显式改 `world`。同一物体松手、落地、反弹都要有动作依据。
- [声音](../scripts/b6_author/sound.py) 读已确认旁白，生成 48 kHz 双声道 PCM。用 `mark` 标事件，`note` 写音高，`tone` 做频率变化和声像。音色有 ping、bass、flute、wind、sea、car、duck。按故事另排旋律、音效、留白和淡出，检查对白可懂度。语音超长会停下。示例里的 pauses.json 是该录音单独校过的插静音采样点，禁止套用到新稿。
- 对照最接近的工程看动作和构图方法。新故事必须重写场景、接触、镜头和声音，用新稿自己的词时和字幕。只在外部编写、审读和运行自己的制作源码，原生渲染器只读工程数据，不载入工程里的 Python。

下面是可运行的握持动作练习。保存为 NEW_SOURCE_DIR/build.py，传入新建的 DIR 和不超过 4 秒的已授权旁白路径。做新片时按实际文案换掉练习内容、时间和配乐，保留写出接口。

```python
import sys
from stage import Stage, key, hold, move
from sound import Mix

project, voice = sys.argv[1:]
s = Stage("garden", 4)
hand = s.track("lift", key(0, [0.33, 0, 0.73], 1.3, [0.48, -0.1, 1.31], 3.8, [0.45, -0.1, 1.25]))
s.actor("ivy", [0, 0, 0], hold(0, "doubt", 1.42, "grin"), right=hand, look=0.7)
s.ball(move(hand, 0, 0, 0.09), 0.105, "ffbb19")
wide = s.shot(0, "Lift the bead", [0.19, 0, 0.98], 5.0, 6)
close = s.shot(1.65, "Inspect the bead", [0.2, 0, 1.42], 2.35, 3)
s.reframe(wide, [0.17, 0, 1.06], 2.1, 5.4)
s.reframe(close, [0.23, 0, 1.27], 1.54, 2.8)
s.mark(0.6, 1.26, 1.36, 2.55)
s.write(project)
mix = Mix(s.duration)
mix.mark(1.3, "bead settles")
mix.note(1.3, 76, 0.04, 0.36)
mix.write(project, voice)
```

```sh
python -B NEW_SOURCE_DIR/build.py DIR VOICE.wav
```

只做竖屏可直接用 `Stage("garden", duration, primary="9:16")`，每镜原生排竖屏。双画幅时每镜用 `reframe` 独立设另一机位，缺镜会报错。按两个工程分别执行脚本。横屏给运动留左右空间，竖屏将主次放在纵深和高度上，重新核对脸、脚底、道具、揭晓点和字幕，不裁切横片。脚本按 project.json 画幅写镜头、时长、抽帧时间、混音与声音事件，不代填原稿、词时、字幕或审核记录。填齐后用 probe-times.txt 中的 CSV 跑 probe，再按下文验收。默认拒绝覆盖，迭代先保留旧工程并建新版本。

## 三套可复现的 20 秒示例

| 工程 | 可学习的动作 | 横竖屏分别看什么 |
| --- | --- | --- |
| [race 蜗牛赛车](../scripts/b6_author/examples/race.py) | 坡道接地、信号灯、刹车和反超 | 横向赛道与竖屏前后景的相对位置 |
| [echo 码头的回声](../scripts/b6_author/examples/echo.py) | 手和玩具共轨、捏压回弹、声源应答 | 海面留白与竖向抬头揭晓 |
| [wish 蒲公英的愿望](../scripts/b6_author/examples/wish.py) | 松手、跟种子越坡、发芽和花海 | 横向移镜与竖向追踪、微距转全身 |

```sh
python -IB scripts/b6_author/kit.py example race DEMO_WIDE --ratio 16:9 --preview
python -IB scripts/b6_author/kit.py example race DEMO_TALL --ratio 9:16 --preview
```

将 race 换成 echo 或 wish，目标须是 Skill 外未占用的新路径。每个示例自带脚本、旁白、词时、两套字幕、[配乐与音效安排](../scripts/b6_author/examples/score.py)和双机位源码。省略选项只重建并做 preflight，`--probe` 加抽帧，`--preview` 加抽帧和带声预览。示例使用模拟流程，不联网配音，不生成批准记录，不能用于正式交付。按下文检查，不能把能渲染当成已看过成片。

## 工程与坐标

先保留确认过的原稿及原声。[配音规则](b-voice-recommendations.md)不变。正式项目写 story.txt，模拟项目沿用 test-script.txt。project.json 只填 duration，单位秒，必须对应整数帧，30 fps。提供与画面等长的单声道或双声道 PCM mix.wav，含旁白、音乐、语义音效，保留声音依据。words.json 为 text/start/end 数组，用真实词时。captions.json 为 text/start/end 数组，逐条按实际停顿和意群组织单行。白字、深描边、Archivo Black，缺字用现有本机字体回退。默认中心 y 横屏 0.838、竖屏 0.705。确需让开手脚时可在同段统一指定 y，并检查实拍字幕裁片，禁止压住脸、握点和关键信息。

[横屏动作示例](../assets/b6/studio/example-wide.json) 与 [竖屏动作示例](../assets/b6/studio/example-tall.json) 只展示 6 秒的轨迹写法。新建时 shots.json 留空，必须重排自己的表演。禁止把示例作为完成品。完整字段见 [studio.py](../assets/b6/studio/studio.py) 和 [三维接口](../assets/b6/studio/src/b6.h)。

- shots.json 顶层含 tracks 对象与 shots 数组。每镜必须有 start、beat、set、camera、objects。第一镜从 0 开始，按全片秒数递增。下镜开始即切镜。物体用 from、until 指定出现和消失时刻，左闭右开。
- 坐标 [x,y,z] 为右、向远处、高。garden 地面从 z=0 试起。sea 原点有实体码头，甲板中心约 z=1.42。外海可在 [0,-14,0.85] 放 size 为 [7,2,0.2] 的 box，脚底落在 z=0.95。street 是坡道，先试 [3,14,0.8]，纵向移动按 [road](../assets/b6/studio/src/studio.h) 算高度，抽查落脚。sky 只有天空，另加承重面。每个位置需实际检查，固定物与地面共用相机投影。
- camera 用 aim 指向目标，distance 为距离，span 为目标处横向视野。azimuth、elevation、roll 用弧度。blur、light、focus、shadow 控制景深、光、焦点、阴影范围。先固定相机校正接触，再做运镜。全身起步可用 aim [0,0,1.1]、distance 7、span 7、elevation 0.05。近景查头顶，远景查鞋底与阴影，切镜时保持视线与运动方向。
- actor 有 fay、kit、bruno、edd、ivy。at 表示脚底锚点。用 size、lean、bend、stride、phase、side、tilt 控制体态，left/right 为手的世界坐标，默认值采用自然手势。blink 取 0 到 1，look、gaze 各取 -1 到 1。face 必填，支持 caught、doubt、dry、flat、gasp、grin、idea、laugh、proud、sly、smile、strain、teeth、tip、wink。先视线再伸手，手掌与握点同轨，放开才分离。走路按步长编排并查支撑脚滑动。内置角色和场景有限，独特新造型或复杂机关需另行建模，先说明缺口。
- shape 有 box、ball、cylinder、line、curve、triangle、stone、house、lighthouse。color 用 #RRGGBB。box 用全尺寸和 yaw、tilt，ball 用半径三元组。线、圆柱及曲线用 at、end，弧和三角形还要 via。灯塔是海岛固定景物。按多个基本体组合新物件，共享同一主轨迹。材质选择见 MATERIALS。
- 轨迹以 @名字 引用。数值和三维向量可做关键帧，ease 可选 smooth、linear、in、out、hold，表情用 hold。时间是全片绝对秒数。以下写法让物体相对手移动，偏移为世界坐标。

```json
{"grip":{"keys":[[0,[0.2,-0.1,1.1]],[0.6,[0.3,-0.1,1.4]]],"ease":"smooth"},"handle":{"base":"@grip","offset":[0,0,0.12]}}
```

## 预览与验收

只看开头可运行 `node scripts/autopilot.mjs preview PROJECT --seconds 1`。时长至少一帧，按 30 fps 就近取整。短于全片时单独写入 `preview-short.mp4` 和 `preview-short.json`，不能用于审片或批准。省略时长或达到全长时仍生成完整的 `preview.mp4` 和 `preview.json`。预览和正式渲染会在标准错误流显示帧数进度，标准输出保留 JSON。

按 workflow 顺序跑 preflight、probe --times、preview。时间用逗号分隔，包含每个接触点和切点前后、运镜极值。preflight 校验逐帧参数和音频范围，不判断画面。probe 看静帧，preview 为短边 540 的带声预览。重做前归档旧版本和证据。

对当前 MP4 跑 review-pack、caption-check、style-check --beats，带声原速完整看一遍，另查各镜头和关键帧。逐项写下实际观察，问题未解决保留 pending。确认原速听审和观察结果后才能填写 observed 与各项 pass。check-review 绑定最新清单、项目、字体、音轨及影片。用对应的 index 和实际对照片填写[完整性检查](b-delivery-completeness.md)，再 verify-delivery。模拟项目仅可 local_preview。

正式项目获得用户对当前预览的真实确认和授权后才能 approve --confirmation，随后 render 输出短边 1080。对 render.mp4 重新执行检查，review-pack 与 check-review 加 --kind render，验收范围用 final_delivery。不得用预览验收代替正式片。任何技术通过都不代表用户同意发布。
