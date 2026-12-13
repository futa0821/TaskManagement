# TaskManagement

Trello 風の**カンバンボード**で、やることをカードにして、状態(未着手 / 作業中 / 完了)を見渡せるタスク管理アプリです。

AIエンジニアコース(スクール)の課題として、要件定義 → 設計 → 実装 の流れを実際の開発に近い形で進めています。利用者は自分 1 人(ログイン・共有はなし)です。

> **現在の状況(2026-12-02)**: データを読み取って、3 列のボードを表示するところまで動きます。カードの追加・編集・削除、ドラッグ操作、並べ替えは、これから作ります(「[機能と現在の状況](#機能と現在の状況)」を参照)。

## 目次

- [機能と現在の状況](#機能と現在の状況)
- [技術スタック](#技術スタック)
- [全体の構成と固定ポート](#全体の構成と固定ポート)
- [事前準備](#事前準備)
- [起動手順](#起動手順)
- [テストと品質チェック](#テストと品質チェック)
- [API](#api)
- [テストデータの注意](#テストデータの注意)
- [フォルダ構成](#フォルダ構成)
- [ドキュメント](#ドキュメント)
- [開発のルール](#開発のルール)
- [困ったとき](#困ったとき)
- [今後の予定](#今後の予定)

## 機能と現在の状況

機能一覧は [機能要件](docs/functional-requirements.md) のとおりです(F-01〜F-10)。

| ID | 機能 | 状況 | 補足 |
|---|---|---|---|
| F-01 | 列の表示(未着手 / 作業中 / 完了) | 完了 | 列ごとに、カードの件数も表示する |
| F-02 | カード追加 | 完了 | 未着手列の「+ カードを追加」から入力モーダルを開き、`POST /api/cards` で保存する。未着手の一番上に入る |
| F-03 | カード表示 | 一部 | タイトル・優先度・期限は表示する。説明文の確認(詳細画面)は未実装 |
| F-04 | カード移動(ドラッグ) | 未実装 | |
| F-05 | カード削除 | 未実装 | |
| F-06 | データ保存 | 一部 | DB(PostgreSQL)に保存する。追加したカードは、再読み込み・再起動後も残る。編集・削除・移動の保存は未実装 |
| F-07 | 優先度の色分け | 完了 | 高=赤、中=黄、低=緑。カードの左端の色と【高】【中】【低】の文字 |
| F-08 | 期限切れ表示 | 完了 | 期限の翌日以降を赤字にする。期限なしは「なし」と表示 |
| F-09 | カード編集 | 未実装 | |
| F-10 | カードの並べ替え | 未実装 | 優先度順・期限順ボタンと、ドラッグでの並べ替え |

## 技術スタック

| 領域 | 技術 | バージョン |
|---|---|---|
| フロントエンド | React / TypeScript / Vite / Tailwind CSS | 19.3.1 / 6.0.3 / 8.4.0 / 4.3.5 |
| バックエンド | Java / Spring Boot / Gradle | 25 / 4.1.2 / 9.8.2 |
| データベース | PostgreSQL(Docker で起動) | 17 |
| 開発環境 | Node.js / npm / Docker Compose | 26.13.1 / 11.20.0 / v5.7.0 |

ほかのライブラリのバージョン、選定理由、まだ導入していない技術(Flyway、springdoc-openapi、dnd-kit、Vitest、Prettier)は、[技術スタック](docs/tech-stack.md) にまとめています。

## 全体の構成と固定ポート

```
ブラウザ(Chrome)
  └ React 画面  ──(REST API / JSON)──▶  Spring Boot サーバー  ──(SQL)──▶  PostgreSQL
   フロントエンド                          バックエンド                     データベース
   localhost:5173                         localhost:8080                  localhost:5432
```

| 対象 | ポート | 備考 |
|---|---|---|
| フロントエンド(Vite) | **5173** | `strictPort: true`。使用中のときは、別のポートへ移らずエラーで止まる |
| バックエンド(Spring Boot) | **8080** | Spring Boot の既定値 |
| DB(PostgreSQL) | 5432 | `docker-compose.yml` |

- 開発中は、フロントエンドが `/api` への通信をバックエンド(8080)へ中継します(proxy)。ブラウザからは同じ 5173 番への通信に見えるため、CORS の設定は要りません。
- **別のポートでの起動はしません。** 画面からバックエンドへの通信先が 8080 に決まっているため、別のポートで動かすと、画面にデータが出なくなります。使用中のときの手順は、「[困ったとき](#困ったとき)」を参照してください。

## 事前準備

次のものをインストールします(Windows 11 で動作確認しています)。

| 必要なもの | バージョン | 確認コマンド | 用途 |
|---|---|---|---|
| Java(JDK) | 25 | `java -version` | バックエンドの実行 |
| Node.js | 26.13.1(LTS) | `node -v` | フロントエンドの実行環境(npm と Vite) |
| Docker Desktop | Docker 29.9.3、Compose v5.7.0 で確認 | `docker --version` | DB の起動 |
| Git | 2.55.0 で確認 | `git --version` | ソースの取得 |

**PowerShell で `npm` が実行できないとき**(「このシステムではスクリプトの実行が無効になっています」というエラー)は、次を 1 回だけ実行します。

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**複数の Java が入っているとき**は、ターミナルで Java 25 を指定します(そのターミナルを閉じるまで有効)。

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-25.0.5.8-hotspot"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version   # 25 と表示されればOK
```

## 起動手順

リポジトリを取得してから、**DB → バックエンド → フロントエンド** の順に起動します。ターミナルは 3 つ使います。

```powershell
git clone https://github.com/futa0821/TaskManagement.git
cd TaskManagement
```

### 1. DB を起動する(ターミナル 1)

Docker Desktop を起動してから、リポジトリ直下で実行します。

```powershell
docker compose up -d
```

`docker compose ps` で、状態が `healthy` になれば準備完了です。

### 2. バックエンドを起動する(ターミナル 2)

```powershell
cd backend
.\gradlew.bat bootRun
```

初回は、Gradle 本体と部品のダウンロードで数分かかります。`Started TaskmanagementApplication` と表示されれば起動しています(http://localhost:8080)。

### 3. フロントエンドを起動する(ターミナル 3)

```powershell
cd frontend
npm install      # 初回だけ(2回目以降は不要)
npm run dev
```

`Local: http://localhost:5173/` と表示されれば起動しています。

### 4. ブラウザで開く

http://localhost:5173/ を開くと、3 列のボードが表示されます。

- 初期データは 10 件で、未着手 4 / 作業中 3 / 完了 3 です。
- コードを保存すると、ブラウザの画面が自動で更新されます(ホットリロード)。

### 止めるとき

- フロントエンド、バックエンド:それぞれのターミナルで `Ctrl + C`
- DB:`docker compose stop`(データは残る)。データも消すときは `docker compose down -v`

## テストと品質チェック

| 対象 | コマンド | 実行する場所 |
|---|---|---|
| バックエンドのテスト | `.\gradlew.bat test` | `backend/` |
| フロントエンドの文法チェック(ESLint) | `npm run lint` | `frontend/` |
| フロントエンドの型チェックとビルド | `npm run build` | `frontend/` |

バックエンドのテストは、DB(`docker compose up -d`)を起動してから実行します。自動テストはテスト専用のデータを使い、終わると元に戻すため、開発用 DB のデータには影響しません(「[テストデータの注意](#テストデータの注意)」を参照)。

## API

バックエンドが提供する API です(読み取りと、カードの登録)。詳しい説明と動作確認の方法は [backend/README.md](backend/README.md) にあります。

| メソッドと URL | 内容 |
|---|---|
| `GET /api/columns` | 列の一覧(表示順) |
| `GET /api/cards` | カードの一覧。`?columnId=2` で列を絞り込める |
| `GET /api/cards/{id}` | カード 1 件。存在しない ID は 404 |
| `POST /api/cards` | カードの登録。成功は 201 Created、入力不正は 400 |

ブラウザのアドレス欄に http://localhost:8080/api/cards と入れると、バックエンドだけで動作を確認できます。

## テストデータの注意

- `backend/src/main/resources/data.sql` に、列 3 件とカード 10 枚の初期データがあります。
- **バックエンドを起動するたびに自動で実行されます**が、**列が 1 件もない初回だけ**データを入れます。2 回目以降の起動では何もしないので、**画面から追加したカードは、再起動しても消えません**。
- 初期データに戻したいときは、DB のボリュームごと作り直します(`docker compose down -v` のあと `docker compose up -d`)。追加したデータも、すべて消えます。
- 自動テストは、テスト専用のデータ(`backend/src/test/resources/test-data.sql`)を使い、終わると元に戻します。開発用 DB のデータには影響しません。

## フォルダ構成

```
TaskManagement/
├─ README.md              このファイル
├─ CLAUDE.md              開発のルール(Claude Code 向け。GitHub の流れ、ポート固定など)
├─ docker-compose.yml     DB(PostgreSQL)の起動設定
├─ backend/               バックエンド(Java / Spring Boot)  → backend/README.md
├─ frontend/              フロントエンド(React / TypeScript / Vite)  → frontend/README.md
├─ docs/                  設計書(要件定義、画面、データ、技術スタックなど)
├─ mock/                  画面の試作品(HTML / CSS / JavaScript。設計の確認用)
└─ .claude/skills/        Claude Code 用のスキル(server-port: サーバー起動とポート固定の手順)
```

## ドキュメント

設計書は `docs/` にあります。

| 文書 | 内容 |
|---|---|
| [要件定義書](docs/requirements.md) | 背景・目的、利用者・環境、対象外、完了条件、決定事項(文書の入口) |
| [機能要件](docs/functional-requirements.md) | 機能一覧(F-01〜F-10)、ユースケース |
| [非機能要件](docs/non-functional-requirements.md) | 性能、環境、使いやすさなどの条件(NF-01〜15) |
| [画面設計書](docs/screen-design.md) | 画面一覧、ワイヤーフレーム、画面要件 |
| [データ設計書](docs/data-design.md) | ER 図、テーブル構成、制約、インデックス |
| [技術スタック](docs/tech-stack.md) | 使う技術、バージョン、導入状態、選定理由 |
| [画面モック計画](docs/mock-plan.md) | 画面の試作品(`mock/`)の計画 |

## 開発のルール

詳しくは [CLAUDE.md](CLAUDE.md) を参照してください。

- **流れ**: issue 作成 → ブランチ作成 → 実装 → コミット → PR 作成 → マージ
- **ブランチ名**: `<種類>/<issue番号>-<英語の短い説明>`(例: `feature/12-task-list-api`)。種類は `feature`、`fix`、`docs`、`chore`
- **コミットメッセージ**: 日本語の Conventional Commits 形式で、末尾に issue 番号を付ける(例: `feat: タスク一覧取得APIを追加 (#12)`)
- **master への直接コミット・push は禁止**。必ず PR を経由する(PR 本文に `Closes #<issue番号>` を書く)
- **サーバーのポート固定**: backend は 8080、frontend は 5173。別ポートでの起動は禁止

## 困ったとき

| 症状 | 原因と対処 |
|---|---|
| `docker compose` が `dockerDesktopLinuxEngine` に接続できないというエラーになる | Docker Desktop が起動していない。起動して、完全に立ち上がるまで待ってから、もう一度実行する |
| ブラウザで「接続が拒否されました」(localhost:5173) | フロントエンドのサーバーが動いていない。`frontend/` で `npm run dev` を実行する |
| 画面は出るが、カードが表示されない(「エラー」と出る) | バックエンド(8080)か DB が動いていない。バックエンドのターミナルと `docker compose ps` を確認する |
| `npm` で「スクリプトの実行が無効」というエラー | 「[事前準備](#事前準備)」の `Set-ExecutionPolicy` を実行する |
| バックエンドが `Port 8080 was already in use` で止まる | 8080 を使っている別のプロセスがある(前回のサーバーが残っていることが多い)。下の手順で特定して止め、もう一度起動する |
| フロントエンドが `Port 5173 is already in use` で止まる | 5173 を使っている別のプロセスがある。下の手順で特定して止め、もう一度起動する |

**ポートを使っているプロセスの特定と停止**(例: 5173 の場合)

```powershell
netstat -ano | findstr ":5173 "     # 右端の数字が PID(プロセス番号)
tasklist /FI "PID eq <PID>"          # どのプロセスか確認する(node.exe や java.exe なら、前回のサーバー)
Stop-Process -Id <PID>               # 停止する
```

止める前に、プロセス名を必ず確認してください。無関係なアプリを止めないためです。止めたら、同じポートでもう一度起動します。

## 今後の予定

- カードの編集・削除の API(PUT / DELETE)と、画面からの操作(F-05、F-09)。追加(F-02)は実装済み
- ドラッグ&ドロップによる、カードの移動と並べ替え(F-04、F-10。dnd-kit を導入予定)
- 優先度順・期限順の並べ替えボタン(F-10)
- カードの説明文の確認(F-03)
- テーブルの変更管理(Flyway)、API 仕様書の自動生成(springdoc-openapi)、フロントエンドのテスト(Vitest)とコード整形(Prettier)の導入
