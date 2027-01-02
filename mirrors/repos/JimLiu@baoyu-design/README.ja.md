# Open Artifacts

[English](README.md) · [简体中文](README.zh-CN.md) · 日本語

> **旧名は `baoyu-design` です。** このプロジェクトは
> [baoyu-design](https://github.com/JimLiu/baoyu-design)（旧 URL はここにリダイレクトされます）から始まりました。baoyu-design は、claude.ai 風の
> Artifact タイプを、タイプごとに 1 つの skill としてローカルのコーディングエージェントに持ち込みました。Open Artifacts はそれらを、特定のエージェントに依存しないオープンな
> 形式として作り直したものです。1 つのローカルデーモン、1 つのページフレーム、1 つの `/open-artifacts` skill、そしてエージェントアプリごとのプラグインで構成されます。

**Open Artifacts を使うと、どんなコーディングエージェントでも、ただのファイルではなく、人が開いて編集し、コメントできるものを作れます。** エージェントに、
スライドデッキ、UI デザイン、デザインシステム、ホワイトボード、スプレッドシート、データダッシュボード、ドキュメント、短いアニメーション映像を頼むと、エージェントはファイルの入ったプレーンなフォルダーを書き出します。
ローカルのページがそれを本物のエディターで開き、タイトルを直したり、付箋を動かしたり、コメントを残したり、エクスポートしたりできます。そして
「Send to agent」で、コメントがエージェントのセッションに送り返されます。

https://github.com/user-attachments/assets/0d141d5a-5176-4ddd-af0d-51c0df259363

すべてはあなたのコンピューター上で動きます。アカウントもアップロードも不要で、特定のモデルやベンダーにも依存しません。モデルに文章を書かせるページやエディター
（答えを採点するクイズ、数式を提案する Sheets など）は、あなたが選んで許可した提供元を使います。自分の API キーか、すでにコンピューターにある
エージェントアプリです。ページは MCP コネクターのツールも呼び出せますが、ツールごとに許可が必要です（[設定](docs/settings.md#models-permissions-and-connectors)）。

```
  you ──"/open-artifacts slides a 6-slide pitch"──▶ agent (Claude Code, Codex, Cursor, Copilot, …)
                                                     │ writes files
                                                     ▼
                                           ./my-deck/project/deck.json + slides/*.html
                                                     │ served by the local daemon
                                                     ▼
  you ◀── edit · comment · export (PDF/PPTX/PNG/HTML) ── http://127.0.0.1:<port>/a/<id>
   └──────────────── "Send to agent" ──────────────▶ comments arrive back in the agent's session
```

## ドキュメント

ユーザーと AI エージェントの両方に向けた、英語と中国語の完全なガイドは [docs/](docs/README.md) から始まります。

- [Open Artifacts とは](docs/overview.md) — 基本的な考え方、主な利点、クイックスタート。
- [Artifact タイプの概要](docs/artifact-types.md) — 9 つのタイプの比較、選び方、保存モデル。
- [エージェントによる Open Artifacts の使い方](docs/agent-guide.md) — MCP ツール、CLI でのフォールバック、ワークフローのライフサイクル、コメント、安全上のルール。
- [設定と Artifact の保存場所](docs/settings.md) — プロジェクト内か `~/OpenArtifacts` か、その選び方、そして `open-artifacts config`。
- [匿名の統計](docs/statistics.md) — 何を数え、何を送るか（送る内容そのまま）、決して送らないもの、オフにする方法（`open-artifacts statistics off`）。
- [ライブラリページとフォルダー](docs/library.md) — ライブラリページで Artifact をフォルダーに分け、フォルダーをサイトで共有します（このフォルダーはディスク上のフォルダーではありません）。

### エージェント製品を作っていますか？

エージェントアプリ（デスクトップ、IDE 拡張機能、コマンドライン、またはローカルのヘルパーを持つ Web アプリ）を提供しているなら、Open
Artifact をその一部にできます。エージェントは自身のツールで Artifact を作り、ページはあなたの UI に表示され、
ページから送られたコメントは正しいセッションに届きます。まずは
[エージェント製品への Open Artifacts の統合](docs/integrating.md)をご覧ください。Node SDK は
[`@openartifactsai/harness-kit`](packages/harness-kit/README.md) で、[examples/](examples/README.md) には実行できる
アダプターがあります。JavaScript で書かれていないアプリは、stdio ブリッジ（`open-artifacts harness --stdio`）を使います。

## Artifact タイプ

| タイプ | 得られるもの | フォルダーの目印 | エクスポート | ガイド |
|---|---|---|---|---|
| **Slides** | 1920×1080（または 4:3）のデッキ：スライドレール、一覧表示、スピーカーノート、ビルド、トランジション、プレゼンターモード、編集できる図、レイアウトチェック、多角形の画像フレーム | `project/deck.json` | PDF, PPTX, HTML, PNG | [ガイド](docs/types/slides.md) · [SKILL](artifact-types/slides/SKILL.md) |
| **Design** | ライブな `.dc.html` アートボードを並べた無限キャンバス：画面、コンポーネント、クリックで遷移するプロトタイプ、メモ、ページ | `project/canvas.json` | PNG, JPEG, PDF, HTML | [ガイド](docs/types/design.md) · [SKILL](artifact-types/design/SKILL.md) |
| **Design System** | ブランドブック：トークン、コントラストチェック付きの色、書体見本、ライブなコンポーネントプレビュー、アセット。デザイン、デッキ、ダッシュボード、映像にインストールできます | `project/design-system.json` | — | [ガイド](docs/types/design-system.md) · [SKILL](artifact-types/design-system/SKILL.md) |
| **Whiteboard** | 共有の無限ボード：付箋、図形、矢印、手書き、画像、表、埋め込み、ライブカーソル、タイマー | `db/board/meta.json` | PNG, GIF, MP4 | [ガイド](docs/types/whiteboard.md) · [SKILL](artifact-types/whiteboard/SKILL.md) |
| **Sheets** | 共有のスプレッドシート：複数のシート、本格的な数式エンジン、数値の書式、罫線、セルの結合、フィルター付きのテーブル、ドロップダウン、チェックボックス、条件付き書式、行の固定とグループ化、セルからのグラフ、CSV のインポート、セルの履歴、自分のモデルを使って言葉から作る数式・ルール・グラフ | `sheet/sheet.json` | XLSX, CSV | [ガイド](docs/types/sheets.md) · [SKILL](artifact-types/sheets/SKILL.md) |
| **Data** | ライブなダッシュボードやレポート：CSV/JSON/テキストのアップロード、ライブな MCP コネクターのクエリ、計算から作るデータセットを、プレーンな HTML/CSS/d3 のページで描画します。Sources で各数値の出どころを確認でき、フィルター、手動での編集、リミックスの下書きにも対応しています | `db/dash/meta.json` | PDF, HTML, JSON | [ガイド](docs/types/data.md) · [SKILL](artifact-types/data/SKILL.md) |
| **Docs** | タブで構成されるリビングドキュメント：見出し、リスト、表、画像、日付、メンション、ドロップダウン。承認または却下できる編集の提案、コメント、タブごとのバージョン履歴。Markdown、Word、PDF をインポートできます | `doc/doc.json` | Markdown, Word, PDF, HTML | [ガイド](docs/types/docs.md) · [SKILL](artifact-types/docs/SKILL.md) |
| **Motion** | 短いアニメーション映像：時間から描画される HTML/CSS/JS のシーン、生成された音楽、粗編集から完成版まで、字幕とナレーション。文字、色、フォント、カット、スタイルを手で変更でき、コメントは特定の瞬間やフレーム内の位置に固定できます | `db/film/meta.json` | MP4, GIF, HTML, ZIP | [ガイド](docs/types/motion.md) · [SKILL](artifact-types/motion/SKILL.md) |
| **Page** | エージェントがまるごと書く自由な HTML ページ：ウィジェット、ツール、ミニゲーム、解説ページ。宣言したランタイム機能（共有データベース、アップロード、コメント、ライブメッセージ、選んだモデル、コネクターのツール）を使えます。セルフホストの Node サイトや Cloudflare サイトにも公開できます | `index.html` | — | [ガイド](docs/types/page.md) · [SKILL](artifact-types/page/SKILL.md) |

各タイプのフォルダーは自己完結した skill です。`SKILL.md` はエージェントにその書き方を伝え、`reference/` は
ファイル形式を説明し、`artifact-type.json` はホストに向けてタイプを記述し、`scripts/`（ビルド後）には CLI とエディターが入っています。

## クイックスタート

### 1. エージェントアプリのプラグインとして使う（推奨）

**Node.js 22.18+**（GitHub からインストールするアプリでは Git も）をインストールしてから、お使いのアプリ用のプラグインを、専用のビルド済みリポジトリーまたは npm パッケージからインストールします。
ファイルを自分でダウンロードしたり展開したりする必要はありません。GitHub に接続できないコンピューターでは、[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) の **Assets** にあるアプリごとの ZIP（例 `open-artifacts-codex.zip`）を使えます。手順は各アプリのガイドにあります。
多くのプラグインにはランタイムとエディターが含まれます。豆包工作と MiniMax Code は互換性のあるランタイムがない場合に初回起動時にダウンロードします。

すでに Open Artifacts がある場合は、Open Artifacts 自身が持っているプラグインを使って、これを代わりに任せることもできます（ダウンロードは不要で、オフラインでも動きます）。
Open Artifacts Desktop（サイドバーの **Agent plugins**）またはコマンドライン（`npm install -g @openartifactsai/cli`）を使うと、コンピューター上のエージェントアプリを見つけ、
それぞれのプラグインのバージョンを表示し、Claude Code、Codex、GitHub Copilot CLI、Grok Build、Cursor、Antigravity、Hermes、Devin、Pi、OMP、OpenCode、MiniMax Code、Trae、
DeepSeek Harness（macOS ではそのアプリ、または PATH 上の npm の `dsh`）、そして macOS では Orca と WorkBuddy のプラグインをインストール、更新、削除できます。

```bash
open-artifacts agents list
open-artifacts agents install claude-code
```

Orca は、プラグインに何を許可するかを一度だけ確認します。Desktop ではその場で尋ね、コマンドラインでは `--approve <fingerprint>` を付けて
もう一度実行するよう案内します。ZCode は自分のプラグインストアからしかプラグインをインストールしないため、`open-artifacts agents guide zcode`
が手順を表示し、`open-artifacts agents prepare zcode` がその手順で使うフォルダーを用意します。豆包工作（Doubao Work）では、
`open-artifacts agents install doubao` が豆包の開発者向けコマンドラインでプラグインをアップロードします（初回は豆包のページでサインインします）。
`open-artifacts agents guide doubao` は、豆包のタスクに貼り付けるプロンプトと、ZIP を手でアップロードする手順も表示します。Kimi Work（macOS）では、`open-artifacts agents install kimi` がアプリ内蔵のコマンドラインでプラグインを Kimi Work の個人プラグイン（Personal）に登録し、そこでワンクリックでインストールします。下の表は、もう一つの方法で、各プラグイン専用のリポジトリーからアプリ自身のコマンドでインストールします。
1 台のコンピューターでは、どちらか一方に統一してください。切り替えたときの動作も含め、詳しくは [Install and upgrade](plugins/README.md#install-and-upgrade) にあります。

| エージェントアプリ | インストール |
|---|---|
| [Claude Code](plugins/claude-code/README.md)（CLI、デスクトップ、IDE） | `claude plugin marketplace add openartifactsai/open-artifacts-claude-code` を実行し、続けて `claude plugin install open-artifacts@open-artifacts` を実行します。 |
| [Codex](plugins/codex/README.md)（CLI、アプリ）と ChatGPT デスクトップ | `codex plugin marketplace add openartifactsai/open-artifacts-codex` を実行し、Plugins で **Open Artifacts** をインストールします。 |
| [Cursor](plugins/cursor/README.md) | `git clone --depth 1 https://github.com/openartifactsai/open-artifacts-cursor ~/.cursor/plugins/local/open-artifacts` を実行し、**Developer: Reload Window** を実行します。 |
| [GitHub Copilot](plugins/copilot/README.md) CLI | `copilot plugin marketplace add openartifactsai/open-artifacts-copilot` を実行し、続けて `copilot plugin install open-artifacts@open-artifacts` を実行します。 |
| VS Code の [GitHub Copilot](plugins/copilot/README.md) | **Chat: Install Plugin from Source** を実行し、`https://github.com/openartifactsai/open-artifacts-copilot` を入力します。 |
| [Antigravity](plugins/antigravity/README.md) | `agy plugin install https://github.com/openartifactsai/open-artifacts-agy` を実行する（または展開した `antigravity/` フォルダーを `~/.gemini/config/plugins/open-artifacts` にコピーする）してから、アプリを再起動します。 |
| [Grok Build](plugins/grok/README.md) | `grok plugin install openartifactsai/open-artifacts-grok --trust` を実行し（または展開した `grok/` フォルダーを `grok plugin install` でインストールし）、新しい `grok` セッションを始めます。 |
| [Grok Bot](plugins/grok-bot/README.md)（xAI のクラウド Bot アプリ。アプリでの動作は未確認） | リリースの **Assets** にある `open-artifacts-grok-bot.zip` を、`npx -y @openartifactsai/cli@latest agents guide grok-bot` が表示するメッセージ（または Open Artifacts Desktop の **Agent plugins** の **Steps**）と一緒に Bot へ送ると、Bot が skill を保存し、すべての Bot で使えます。自分のコンピューターでのコマンド実行を許可してください。Open Artifacts はそこで動き、Node.js 22.18+ が必要です。 |
| [ZCode](plugins/zcode/README.md) | `https://github.com/openartifactsai/open-artifacts-zcode` を恒久的な場所にクローンし、Plugin Marketplace でそのフォルダーをプラグインマーケットプレイスとして追加して、一覧から **Open Artifacts** をインストールします。 |
| [Devin](plugins/devin/README.md)（CLI、Devin Desktop） | `devin plugins install openartifactsai/open-artifacts-devin` を実行し、新しいセッションを始めます。 |
| [WorkBuddy](plugins/workbuddy/README.md)（WorkBuddy AI デスクトップアプリ） | WorkBuddy で `openartifactsai/open-artifacts-workbuddy`（または展開した `open-artifacts-workbuddy` フォルダー）をプラグインマーケットプレイスとして追加し、そこから **Open Artifacts** をインストールして、新しいタスクを始めます。 |
| [豆包工作](plugins/doubao/README.md)（Doubao Work、macOS） | `npx -y @openartifactsai/cli@latest agents install doubao` を実行します（または Open Artifacts Desktop の **Agent plugins** で **Install**。npm のミラーが最新版に追いついていないときは `-y` の後に `--registry=https://registry.npmjs.org` を付けます）。初回は表示されるサインインのリンクを開き、コードを確かめて承認してから、もう一度実行します。そのあと新しい「本地电脑」（ローカルコンピューター）のタスクで、名前を挙げて頼む（「用 Open Artifacts 做……」）か、「技能」（スキル）から選びます。名前を挙げない依頼は豆包自身のスキルが受けます。手でインストールする場合は、リリースの **Assets** にある `open-artifacts-doubao.zip` を「插件 · 技能」（プラグイン・スキル）の「插件」タブの「+ 添加」（追加）→「上传插件」（プラグインをアップロード）でアップロードします。必要に応じて初回の利用時にランタイム（約 40 MB）をダウンロードします。 |
| [Kimi Work](plugins/kimi/README.md)（Moonshot AI のデスクトップアプリ、macOS） | `npx -y @openartifactsai/cli@latest agents install kimi` を実行し（または Open Artifacts Desktop の **Agent plugins** で **Install**）、Kimi Work で **Plugins** の **Personal** タブを開いて **Open Artifacts** をインストールします（＋）。専用のリポジトリーはありません。手でインストールする場合は、`open-artifacts-kimi.zip` を恒久的な場所に展開し、その `kimi/` フォルダーをガイドにあるコマンドで登録します。 |
| [MiniMax Code](plugins/minimax/README.md)（MiniMax のデスクトップエージェントアプリ） | `npx -y @openartifactsai/cli@latest agents install minimax` を実行し（または Open Artifacts Desktop の **Agent plugins** で **Install**）、MiniMax Code で新しいセッションを始めます。専用のリポジトリーはありません。手でインストールする場合は、`open-artifacts-minimax.zip` の `minimax/` フォルダーを `~/.minimax/plugins/open-artifacts` としてコピーします。コンピューターにランタイムがないときは、初回の利用時にダウンロードします。 |
| [Trae](plugins/trae/README.md)（ByteDance の AI IDE、国際版） | `npx -y @openartifactsai/cli@latest agents install trae` を実行し（または Open Artifacts Desktop の **Agent plugins** で **Install**）、Trae で新しいウィンドウを開きます。専用のリポジトリーはありません。手でインストールする場合は、`open-artifacts-trae.zip` の `trae/` フォルダーを `~/.trae/plugins/local/open-artifacts/current` としてコピーし、ガイドにある 3 つのフックを追加します。 |
| [Orca](plugins/orca/README.md)（1.4.276 以降） | 各エージェント自身のプラグインと併用します。`orca plugin install https://github.com/openartifactsai/open-artifacts-orca` を実行し、表示されるアクセス権を確認してから、出力された `--approve <fingerprint>` を付けてもう一度実行します。 |
| [Web 版の ChatGPT](plugins/chatgpt/README.md) | `npx -y @openartifactsai/cli@latest chatgpt --workspace ~/Documents` でコネクターを実行し、HTTPS で接続します。 |
| [DeepSeek Harness](https://www.npmjs.com/package/dsh-open-artifacts) | Plugins で **Add plugin** を選び、npm パッケージとして `dsh-open-artifacts` を入力します。CLI では、Web プロファイル向けに `dsh plugin --profile web add dsh-open-artifacts` を実行します（dsh をインストールしていない場合は `npx -p @deepseek-ai/dsh dsh plugin --profile web add dsh-open-artifacts`。pnpm が必要です）。 |
| [Pi](plugins/pi/README.md) | `pi install npm:pi-open-artifacts` を実行してから、Pi の新しいセッションを始めます。 |
| [OMP](plugins/omp/README.md) | `omp plugin install npm:omp-open-artifacts` を実行してから、OMP の新しいセッションを始めます。 |
| [OpenCode](plugins/opencode/README.md)（OpenCode 2） | `opencode plugin add opencode-open-artifacts` を実行してから、新しいセッションを始めます。 |
| [Hermes Agent](plugins/hermes/README.md) | `https://github.com/openartifactsai/open-artifacts-hermes` を `~/.hermes/plugins/open-artifacts` としてクローンし、`hermes plugins enable open-artifacts` を実行してから、`hermes config set plugins.entries.open-artifacts.allow_gateway_injection true` でターンの開始を許可します。 |

アップグレードするには、リンク先のガイドにあるアプリごとの更新コマンド（`claude plugin update`、`codex plugin marketplace upgrade`、
`copilot plugin update`、`devin plugins update`、クローンしたフォルダーでは `git pull`）を実行してください。これらのリポジトリーはリリースのたびに更新されます。
`open-artifacts agents install` でインストールした場合は、Open Artifacts を更新したあとに `open-artifacts agents update --all` を実行します。
ZIP またはソースのチェックアウトからインストールした場合は、ガイドの Upgrade の節に、リポジトリーへの切り替え方と、新しい ZIP で展開済みフォルダーを置き換える方法があります。
豆包工作では、`open-artifacts agents update doubao`（またはインストールのコマンドをもう一度）を実行するか、新しいリリースの `open-artifacts-doubao.zip` をアップロードします。Grok Bot では、新しい `open-artifacts-grok-bot.zip` を同じメッセージと一緒にもう一度 Bot へ送ります。
Kimi Work では、Open Artifacts を更新したあとに `open-artifacts agents update kimi` を実行し、Kimi Work の **Plugins** の **Personal** タブで **Open Artifacts** の **Update** をクリックします。
MiniMax Code では、Open Artifacts を更新したあとに `open-artifacts agents update minimax` を実行し、新しいセッションを始めます。
Trae では、Open Artifacts を更新したあとに `open-artifacts agents update trae` を実行し、新しいウィンドウを開きます。

Open Artifact（0.22 以前、プラグイン名は `open-artifact`）から移る場合：切り替えるまで古いプラグインはそのまま動き、
ランタイムも自動で更新され続けます。切り替えは、`open-artifacts agents migrate <app>` を実行するか、古いプラグインをアンインストールしてから、上の表のとおり `open-artifacts` を
インストールします。詳しくは [Switching from the `open-artifact` plugin](plugins/README.md#switching-from-the-open-artifact-plugin)、
アプリごとのコマンドは各ガイドにあります。

DeepSeek Harness では、新しいバージョンが提供されたら、Open Artifacts のページで **Update** を使います。以前に
ローカルのチェックアウトをリンクしていた場合は、Plugins でリンクしたプラグインを削除し、npm から `dsh-open-artifacts` を追加してください。

新しいセッションで、次のプロンプトのどれかを試してみてください。

```text
/open-artifacts slides a 6-slide pitch for this repo
/open-artifacts design three landing page options for a coffee shop
/open-artifacts whiteboard a retro board for last sprint
/open-artifacts sheets a monthly budget with categories and totals
/open-artifacts data a dashboard of signups by month from signups.csv
/open-artifacts docs a hiring plan for 2027 with roles, budget and timeline
/open-artifacts motion a 20-second launch animation for this app
/open-artifacts page a team lunch poll that remembers every vote
```

テンプレートも同じ位置に書きます：`/open-artifacts podcast-digest@open-artifacts <リンク>`（[テンプレート](docs/templates.md#use-it)）。

プラグインは、`Artifact`、`ArtifactData`、`ArtifactComments` の MCP ツール、skill、そして
ページのコメントをセッションに戻すフックを追加します。豆包工作のプラグインは skill だけです。エージェントはコマンドラインを使い、
コメントを送ったあとは、エージェントにコメントを見るよう伝えます。各アプリがどのようにコメントを受け取るか、そしてそれぞれで何をテストしたかは、
[plugins/README.md](plugins/README.md) に書かれています。

[MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) を表示できるアプリでは、エージェントは
`ShowArtifact` ツールも使えます。[Codex](plugins/codex/README.md#the-card-in-the-conversation) と
[GitHub Copilot](plugins/copilot/README.md#github-copilot-desktop-app) のデスクトップアプリでは、読み取り専用のプレビューで
スライドをめくったり、棒グラフの値を確認したりできます。編集やコメントには **Open in browser** を選びます。
ほかのアプリでローカルページの埋め込みが許可されている場合は、チャット内で直接編集やコメント、全画面表示ができます。

### 2. ほかのエージェント向けの skill として使う

ビルド済みの skill を [Skills CLI](https://github.com/vercel-labs/skills) でインストールします。これにはデーモンが含まれており、
エージェントはコマンドラインからデーモンを操作します。

```bash
npx skills add openartifactsai/open-artifacts-skills -g
```

`npx skills update` でアップグレードします。Open Artifacts 自身でも skill をインストールできます。`open-artifacts agents skill install --global`（`~/.agents/skills` に完全なコピー）、
または `open-artifacts agents skill install --project <folder>`（プロジェクトに完全なコピー、約 70 MB で git には入れない。`--light` ならグローバルのコピーを実行する小さな `SKILL.md` だけで、コミットしても安全。`--link .claude/skills` を付けると Claude Code も同じコピーを読みます）です。
詳しくは [Install and upgrade](plugins/README.md#for-any-other-agent-the-skill) を参照してください。各リリースは [openartifactsai/open-artifacts-skills](https://github.com/openartifactsai/open-artifacts-skills)
にコミットされ、`vX.Y.Z` タグが付きます。Skills CLI を使わない場合は、`open-artifacts-codex.zip` を展開し、`open-artifacts-codex/` 内の
`codex/skills/open-artifacts/` をエージェントの skill ディレクトリにコピーします。`open-artifacts-codex/` で、次を試せます。

```bash
node codex/skills/open-artifacts/scripts/open-artifacts.mjs artifact '{"action":"list","scope":"types"}'
```

### 3. 1 つのタイプを単独で使う

[ソースからビルド](#ソースからビルド)した後は、ビルドした各タイプのフォルダーを、デーモンなしで単独で実行できます。

```bash
node artifact-types/design/scripts/cli.mjs open ./my-design --type design   # starts a local server, prints the URL
node artifact-types/design/scripts/cli.mjs wait ./my-design                 # blocks until someone presses "Send to agent"
```

ほかのコマンド: `check`、`generate`、`upload`、`context`、`comments`、`history`、`share`、`status`、`stop`、… 引数なしで
CLI を実行すると、一覧がすべて表示されます。

## 自分のサーバーにデプロイする

サイトがあれば、コンピューターの電源が切れていてもアクセスできる Web アドレスを Artifact に持たせられます。ユーザーはサインインして、共有されたものを開き、
一緒に編集やコメントができ、エージェントはそこに公開できます。ガイドは [docs/](docs/README.md) にあります。

- [サイトに Artifact を置く](docs/hosting.md): サイトの仕組みと、どの種類を運用するか。まずはここから。
- [自宅やオフィスのネットワークで](docs/hosting-lan.md): ドメインなし、プレーンな http。
- [ドメイン付きの自分のサーバーで](docs/hosting-server.md): Caddy を使った Docker Compose、サインインのプロバイダー、AWS。
- [Cloudflare で](docs/hosting-cloudflare.md): D1 と Durable Objects を使う Worker。
  - [GitHub Actions からデプロイする](docs/hosting-cloudflare.md#deploy-from-github-actions): 同じサイトをテンプレートリポジトリーから。
- [コンピューターとエージェントをつなぐ](docs/connecting-agents.md): `open-artifacts site add`（または `remote add`）、公開、
  新しい Artifact の自動公開、インストール時のプリセット、リモート MCP、ダッシュボードのデータ。
- [プラグイン](docs/plugins.md): 会社のサインイン、独自のサービスからの権限、ルール、イベント、
  招待メール。プラグインの使い方と書き方。

## 開発

PR の増加とメンテナンス体制の都合により、現在外部からのプルリクエストは受け付けていません。問題を見つけた場合は、状況を詳しく書いて [Issue を作成](https://github.com/openartifactsai/open-artifacts/issues/new/choose)してください。ローカル環境の準備や Issue のガイドラインは [CONTRIBUTING.md](CONTRIBUTING.md)（英語）にあります。

### ソースからビルド

ソースのチェックアウトから、依存関係をインストールし、ワークスペースとプラグインのフォルダーをビルドします。

```bash
npm ci
npm run build
node scripts/build-plugins.mjs
```

ローカルでプラグインを開発するときは、インストールガイドで展開したフォルダーを使う箇所で `dist/plugins/` を使ってください。

最新のローカルソースから Desktop をホットアップデート付きで動かすには、リポジトリーのルートで `npm run desktop` を実行します。
足りない依存関係をインストールし、ランタイムとアプリをビルドして、変更を監視します。React/CSS はその場で更新され、ランタイムの
変更は再ビルドしてデーモンだけを再起動します（開いているタブは再読み込みされます）。メインプロセスと preload の変更は、
ターミナルで `r` を入力するまで再起動しないので、アプリが勝手に前面に出ることはありません。開発用のプロファイルは `.desktop-dev/`、デーモンのポートは 4890 で、
`npm run desktop -- --home /tmp/oa-desktop --port 4891` で変更できます。エージェントは別のデーモンを使うため、Desktop から
エージェントと一緒に Artifact を作るには `npm run desktop -- --shared-home` を実行します。[Desktop 開発ガイド](apps/desktop/DEVELOPMENT.md)を参照してください。

```bash
npm run typecheck
npm test             # unit tests (node --test)
npm run e2e          # end-to-end: drives the built types with the CLI and Chrome, see e2e/README.md
```

`crates/` の Rust クレートは WebAssembly にコンパイルされます。その出力は `packages/wasm-*/generated/` にコミットされているため、
Rust が必要になるのはクレートを変更するときだけです。

```bash
node scripts/build-wasm.mjs   # needs cargo + wasm32-unknown-unknown, wasm-bindgen, wasm-opt
```

### リリース

`node scripts/build-npm.mjs` は、npm パッケージを `dist/npm/` に用意します。`@openartifactsai/*` のライブラリ（型宣言付きで
JavaScript にコンパイル）、`@openartifactsai/cli`（デーモンを同梱した `open-artifacts` コマンド）、
`dsh-open-artifacts`、`pi-open-artifacts`、`omp-open-artifacts`、そして `opencode-open-artifacts` です。リリースの手順は次のとおりです。

1. `node scripts/bump-version.mjs x.y.z` でバージョンを上げます（すべてのパッケージ、プラグインのマニフェスト、組み込みタイプで同じバージョンを共有します）。
2. `node scripts/changelog.mjs` を実行して前回のタグ以降のコミットを確認し、[CHANGELOG.md](CHANGELOG.md) の先頭に
   使う人にとって何が変わったか（Added / Changed / Fixed）を書いた `## [x.y.z] - date` のエントリーと、
   末尾にその比較リンクを追加します。
3. コミットしてから、タグ（`v0.9.0`）をプッシュします。[Publish to npm](.github/workflows/publish-npm.yml) ワークフローは、
   そのタグの変更履歴のエントリーを必須とします。npm の trusted publishing で新しいバージョンのパッケージを公開し、
   タグの GitHub リリースに 各プラグインの `open-artifacts-<app>.zip` を添付して、変更履歴のエントリーをリリースノートとして使います。
   続いて、各プラグインのビルドを、アプリがインストール元にするリポジトリー（`open-artifacts-claude-code`、`-codex`、`-copilot`、
   `-cursor`、`-devin`、`-zcode`、`-hermes`、`-agy`、`-grok`、`-workbuddy`、`-orca`）に、skill を `open-artifacts-skills` にコミットし、
   バージョンのタグを付けます。インストール済みのプラグインは、各アプリの更新コマンドで更新できます。
   ウェブサイトはこのリポジトリの外で管理され、リリースの後に別途デプロイされます。

npm にまだ存在しないパッケージは、最初のリリースの前に一度だけコンピューターから名前を確保します。
`node scripts/publish-npm.mjs --claim` は、用意したバージョンを公開し、ワークフローを trusted publisher として設定します。
`node scripts/publish-npm.mjs` でもコンピューターから公開できます（`--dry-run` で事前に確認できます）。

Open Artifacts として最初のリリースである 0.23.0 は、古い名前でインストールされたものがそこへ更新できるよう、古い名前でも一度だけ
コンピューターから公開します。`node scripts/build-npm.mjs --legacy` が `@open-artifact/cli`、`dsh-open-artifact`、`pi-open-artifact`、
`omp-open-artifact` を用意し、`node scripts/publish-npm.mjs --legacy` が公開し、そのあと `node scripts/publish-npm.mjs --deprecate-legacy`
が古い名前を deprecated にします（[Build, test and release](docs/references/build-test-release.md#releasing) を参照）。

Open Artifacts Desktop も同じバージョンを使い、タグは別の `desktop-v<version>` です。[Desktop release ワークフロー](.github/workflows/desktop-release.yml)が
macOS 版を Developer ID で署名、公証し、ZIP / DMG のアセットと更新用のメタデータを GitHub に公開します。同じリリースに
Windows x64 のインストーラーとポータブル ZIP（まだコード署名なし）も入ります。署名済みの macOS Apple Silicon 版アプリは、
既定で GitHub にデスクトップの更新を確認しに行きます。サイドバーの設定の横のボタンから、進捗付きでダウンロードし、再起動してインストールできます。
自動ダウンロードは任意です。Open Artifact Desktop 0.19.x はその場でこれに更新され、設定、サインイン、インストール済みの Artifact アプリ、
`open-artifact://` のリンクはそのまま残ります。[デスクトップのリリース設定](apps/desktop/RELEASING.md)を参照してください。

## リポジトリの構成

| パス | 内容 |
|---|---|
| `artifact-types/` | skill としての 9 つのタイプ: `SKILL.md`、`reference/`、`artifact-type.json`（`page` には専用のエディターと CLI がありません）。 |
| `skills/open-artifacts/` | 1 つの `/open-artifacts <type or template>` skill。`vendor/`（ビルド後）にはデーモンが入っています。 |
| `plugins/` | エージェントアプリごとにパッケージした skill。フックと MCP の設定付き（[README](plugins/README.md)）。 |
| **プラットフォーム** | |
| `packages/daemon` | `open-artifacts` デーモン: タイプのレジストリ、Artifact のライブラリ、エージェントのツール、MCP、wake のルーティング、Harness API。 |
| `packages/shell` | デーモンのページ: すべての Artifact を囲む Shell フレーム、`/` のライブラリページ（`packages/library-page`、設定ビュー付き）、サイトのホームページ。 |
| `packages/protocol` | デーモン、ハーネスのアダプター、タイプサーバー、Shell、ページが共有する型付きの契約。 |
| `packages/harness-kit` | エージェントアプリがデーモンに接続し、ページを表示し、wake を受け取るための SDK（[README](packages/harness-kit/README.md)）。 |
| `packages/runtime` | `window.openartifacts`。ページが使う機能の API（ファイル、アップロード、ユーザー、エージェント、プレゼンス、ダウンロード）。 |
| `packages/type-server`, `packages/server-sdk` | タイプごとのローカルサーバーと `cli.mjs`。共有のサーバーコード。 |
| **タイプ** | |
| `packages/slides-core`, `slides-editor` | Slides のモデル（HTML のサブセット、`deck.json`）とエディター。 |
| `packages/design-core`, `design-editor`, `dc` | Design のモデル（`canvas.json`）、エディター、`.dc.html` のアートボード形式。 |
| `packages/design-system-core`, `design-system-editor` | Design System のモデル（トークンの文法、CSS コンパイラー）とエディター。 |
| `packages/whiteboard-core`, `whiteboard-editor` | Whiteboard のモデル（スキーマ、ライブ同期、ジオメトリ）とエディター。 |
| `packages/sheets-core`, `sheets-editor` | Sheets のモデル（ワークブック、セル、スタイル、テーブル、グラフ）とエディター。 |
| `packages/data-core`, `data-editor` | Data のモデル（データセット、クエリ、ルール、ダッシュボードのページ）とエディター。 |
| `packages/docs-core`, `docs-editor` | Docs のモデル（ID 付きのブロックと文字、操作、提案、Markdown）とエディター。 |
| `packages/motion-core`, `motion-stage`, `motion-audio`, `motion-export`, `motion-editor` | Motion のモデル（映像のストア、シーン、手作業の記録）、サンドボックス化されたステージとその `kit`、音楽の合成、MP4/GIF/HTML/ZIP のエクスポート、プレーヤー。 |
| **共有** | |
| `packages/live-store` | Whiteboard、Data、Motion が共有するライブなドキュメント同期。 |
| `packages/ui`, `editor-kit`, `export-kit` | UI キット（Base UI + Tailwind）、エディター間で共有するもの（コメント、履歴、プレゼンスなど）、ブラウザ側のエクスポート。 |
| `packages/canvas-engine`, `wasm-*`, `crates/` | WebGL2 のキャンバスエンジンと、その背後にある Rust/WebAssembly のクレート。エクスポート、ホワイトボードのジオメトリ、データのルール、シートの数式エンジン、モーション（GIF/MOV のエンコード、フラッシュの解析）。 |
| `examples/` | エージェントアプリの実行できる統合例（[README](examples/README.md)）。 |
| `e2e/` | エンドツーエンドテスト。 |
| `scripts/` | `build.mjs`、`build-plugins.mjs`、`build-skill.mjs`、`build-wasm.mjs`。 |

## ライセンス

[Apache License 2.0](LICENSE)。[NOTICE](NOTICE) を参照してください。
