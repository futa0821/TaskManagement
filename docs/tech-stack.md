# 技術スタック:Trello風タスク管理アプリ

作成日:2026-10-24 / 更新日:2026-12-02 / 作成者:futa / 版数:0.5 / 状態:決定(課題の指定に沿って選定。バージョンは構築後の実測値)
関連文書:[要件定義書](requirements.md)、[非機能要件](non-functional-requirements.md)、[データ設計書](data-design.md)

## 改訂履歴
| 版数 | 日付 | 内容 |
|---|---|---|
| 0.1 | 2026-10-24 | 候補の整理(未決定) |
| 0.2 | 2026-11-02 | 課題の指定(Java/Spring Boot、React、PostgreSQL、Next対象外)に沿って決定版に変更 |
| 0.3 | 2026-11-02 | 追加の指定を反映。ビルドツールを Maven から Gradle に変更し、Tailwind CSS と npm を追加 |
| 0.4 | 2026-11-08 | バックエンドの環境構築に合わせて、Java を 21 から 25(LTS)に、Spring Boot を 3.x系から 4.1系(4.1.2)に変更 |
| 0.5 | 2026-12-02 | バックエンド・フロントエンド・DB の環境構築が済んだため、実際に使っているバージョンを記載。各技術に「状態」(導入済み/未導入)を追加。実態に合わせて訂正:PostgreSQL 16系→17、`compose.yaml`→`docker-compose.yml`、JUnit 5→JUnit 6。Node.js の位置づけを補足 |

## 1. 課題での指定
- バックエンド:Java と Spring Boot
- フロントエンド:React(Next.js は今回は対象外)
- データベース:PostgreSQL
- 上記以外のツールは、これらに合わせて選定する

追加で指定されたツール(2026-11-02):
- フロントエンド:React + Vite + TypeScript + Tailwind CSS + dnd-kit + npm
- バックエンド:Java + Spring Boot + Gradle + REST API
- データベース:PostgreSQL

## 2. 前提(これまでに決まっていること)
- 実際のDBを使って運用し、バックエンドを作る(2026-10-20 決定)
- 利用者は1人で、マルチユーザー対応・ログインはしない
- 画面は1ページだけ(NF-08)。Next.js が不要な点とも合う
- 対応ブラウザは Chrome の最新版(Windows)、画面幅は1280px以上(NF-05、NF-06)
- カードを列の間でドラッグして移動できること(F-04)、列内で並べ替えられること(F-10)
- ER図は Mermaid 記法で書く
- 想定カード枚数は200枚まで(NF-01)

## 3. 全体像
```
ブラウザ(Chrome)
  └ React画面  ──(REST API / JSON)──▶  Spring Boot サーバー  ──(SQL)──▶  PostgreSQL
   フロントエンド                          バックエンド                     データベース
   localhost:5173                         localhost:8080                  localhost:5432
```

開発中は、フロントエンド(Vite)が `/api` への通信をバックエンドへ中継する(proxy)。ブラウザからは同じ 5173 番への通信に見えるため、CORS の問題が起きない。

### 固定ポート
別のポートでの起動は禁止(理由と手順は、リポジトリ直下の `CLAUDE.md` と `.claude/skills/server-port/SKILL.md`)。

| 対象 | ポート | 設定の場所 |
|---|---|---|
| フロントエンド(Vite) | 5173 | `frontend/vite.config.ts`(`port: 5173`、`strictPort: true`) |
| バックエンド(Spring Boot) | 8080 | Spring Boot の既定値(`application.yml` に指定なし) |
| DB(PostgreSQL) | 5432 | `docker-compose.yml` |

## 4. 採用する技術

「状態」の意味は次のとおり。
- **導入済み**:実際に導入して動かしている。バージョンは 2026-12-02 時点の実測値。
- **未導入(予定)**:設計では採用と決めたが、まだ導入していない。導入するときにバージョンを記載する。

### 4.1 バックエンド
| 項目 | 採用 | バージョン | 状態 | 選定理由 |
|---|---|---|---|---|
| 言語 | Java | 25(LTS)。実測 25.0.5(Eclipse Adoptium) | 導入済み | 課題の指定。LTS(長期サポート版)で現場の標準 |
| フレームワーク | Spring Boot | 4.1.2 | 導入済み | 課題の指定(4系の最新)。構築時(2026-11-08)の最新の安定版 |
| ビルドツール | Gradle | 9.8.2(Gradle Wrapper。別途インストール不要) | 導入済み | 指定。設定ファイル(build.gradle)で、ライブラリの取得・ビルド・テスト・起動を管理する。`./gradlew bootRun` でサーバーを起動できる |
| Web(API の受付) | Spring Web MVC / 組み込み Tomcat | Spring Framework 7.0.10 / Tomcat 11.0.27 | 導入済み | Spring Boot 標準。Spring Boot が版を管理する |
| API方式 | REST API | (方式のため版なし) | 導入済み | 指定。URL と HTTPメソッド(GET/POST/PUT/DELETE)で操作を表し、データは JSON(Jackson 3.1.7)でやり取りする |
| DBアクセス | Spring Data JPA(Hibernate) | Spring Data JPA 4.1.2 / Hibernate ORM 7.4.13.Final | 導入済み | Spring標準。SQLを直接書かずに操作できる |
| DBドライバ | PostgreSQL JDBC ドライバ | 42.7.14 | 導入済み | Java から PostgreSQL につなぐ部品。Spring Boot が版を管理する |
| 入力チェック | Bean Validation(Hibernate Validator) | 9.1.5.Final | 部品のみ導入済み | Spring Boot標準。タイトル50文字以内などをバックエンドでも検査する。追加・更新の API(未実装)で使う予定 |
| 表の管理 | Flyway | - | 未導入(予定) | 表の作成・変更をSQLファイルで履歴管理できる。データ設計書の物理設計をそのままSQL化できる。現在は、JPA(`ddl-auto: update`)と `data.sql` で代用している |
| API仕様書 | springdoc-openapi(Swagger UI) | - | 未導入(予定) | API仕様書を自動生成でき、要件定義書に載せやすい。現在の API 一覧は `backend/README.md` に手書きしている |
| テスト | JUnit(JUnit Jupiter)、Spring Boot Test | JUnit 6.0.3 / Mockito 5.23.0 / AssertJ 3.27.7 | 導入済み | 標準。設計時は「JUnit 5」と書いたが、Spring Boot 4.1.2 の管理では JUnit 6.0.3 が使われる |

### 4.2 フロントエンド
| 項目 | 採用 | バージョン | 状態 | 選定理由 |
|---|---|---|---|---|
| ライブラリ | React(react-dom) | 19.3.1 | 導入済み | 指定。画面を部品(コンポーネント)に分けて作れる |
| 言語 | TypeScript | 6.0.3 | 導入済み | 指定。JavaScriptに型を足した言語。実行前に間違いに気づける。React現場の標準。2026-12-02 時点の最新は 7.0.2。Vite の雛形が `~6.0.3`(6.0系のみ)を指定しているため、6.0.3 を使っている |
| ビルドツール | Vite(+ @vitejs/plugin-react) | 8.4.0(+ 6.3.0) | 導入済み | 指定。起動が速く、Next.js なしの React 単体で標準的。旧CRAは非推奨 |
| スタイル | Tailwind CSS(+ @tailwindcss/vite) | 4.3.5(+ 4.3.5) | 導入済み | 指定。小さなクラス名(例:`p-4` は余白、`text-red-500` は赤い文字)を組み合わせてデザインする。優先度の文字色(F-07)などに使う |
| パッケージ管理 | npm | 11.20.0(実行環境の Node.js は 4.3 のとおり) | 導入済み | 指定。ライブラリを `package.json` に記録し、`npm install` でまとめて導入する |
| ドラッグ操作 | dnd-kit | - | 未導入(予定) | 指定。列間の移動・列内の並べ替え(F-04、F-10)を作りやすい |
| API通信 | 標準の fetch | (ブラウザ標準) | 導入済み | まずは追加ライブラリなし。必要になれば TanStack Query を検討 |
| 文法チェック | ESLint(+ typescript-eslint) | 10.16.0(+ 8.74.0) | 導入済み | コードの書き方の間違い・よくない書き方を見つける標準的な道具。`npm run lint` で実行 |
| テスト | Vitest | - | 未導入(予定) | Vite に合うテストの標準的な道具 |
| コード整形 | Prettier | - | 未導入(予定) | 字下げ・改行を自動で整え、書き方のばらつきを防ぐ |
| 開発中の通信 | Vite の proxy 設定 | (Vite の機能) | 導入済み | `/api` をバックエンド(localhost:8080)へ中継する。フロントとバックエンドのポートが違っても、CORS(別オリジンへの通信制限)の問題を避けられる |

### 4.3 データベース・開発環境
| 項目 | 採用 | バージョン | 状態 | 選定理由 |
|---|---|---|---|---|
| DB | PostgreSQL | 17(Docker イメージ `postgres:17`。実測 17.12) | 導入済み | 指定。実務で広く使われる。設計時は16系としたが、実際の構築(`docker-compose.yml`)では 17 を使っている |
| DBの起動 | Docker Compose(Docker) | Compose v5.7.0 / Docker 29.9.3 | 導入済み | PostgreSQL のインストール作業を避け、`docker compose up -d` で同じ環境を再現できる。設定は `docker-compose.yml` |
| フロントの実行環境 | Node.js | 26.13.1(LTS) | 導入済み | npm と Vite を動かすために必要。バックエンド(サーバー側)には使わない |
| ソース管理 | Git / GitHub | Git 2.55.0 | 導入済み | 構成は backend/、frontend/、docker-compose.yml、docs/。運用ルールは `CLAUDE.md` |
| 開発に使う OS | Windows 11 | (Windows 11 Pro) | - | 対応ブラウザは Chrome の最新版(NF-05) |

### 4.4 バージョンの確認方法(更新するとき用)
バージョンを更新したときは、次のコマンドで確認して、この文書も書き換える。

| 対象 | コマンド(実行する場所) |
|---|---|
| Java、Gradle | `.\gradlew.bat -version`(`backend/`) |
| Spring Boot、Hibernate など | `build.gradle` の `org.springframework.boot` の版。管理される部品の版は `.\gradlew.bat dependencies --configuration runtimeClasspath`(`backend/`) |
| フロントのライブラリ | `npm ls --depth=0`(`frontend/`) |
| Node.js、npm | `node -v`、`npm -v` |
| PostgreSQL | `docker exec taskmanagement-db postgres --version` |
| Docker、Compose、Git | `docker --version`、`docker compose version`、`git --version` |

## 5. 採用しなかった技術と理由
| 技術 | 理由 |
|---|---|
| Next.js | 課題で対象外。画面が1ページで、サーバー側描画も不要 |
| Maven | Gradle と役割は同じ。Gradle が指定されたため不採用 |
| MyBatis | SQLを自分で書く方式。今回は Spring 標準の JPA を採用 |
| SQLite、Python | 課題の指定(PostgreSQL、Java)により不採用 |
| Node.js(バックエンドとして) | 課題の指定(Java)により、サーバー側には不採用。フロントの開発道具(npm、Vite)の実行環境としては使う(4.3) |
| 素の HTML + JavaScript | 課題の指定(React)により、モック(mock/)のみで使用 |

## 6. 決めたあとの見直し項目
- 非機能要件:NF-04(データ容量)、NF-07(導入。Java、Node.js、Docker が必要になる)、NF-10〜14(localStorage前提からDB前提へ)
- 要件定義書:2章、7章、8.3
- データ設計書:9章の物理設計(データ型、SQL制約、インデックス、文字数検査をどちらで行うか)
  - 文字数検査の方針案:画面とバックエンドの両方(Bean Validation)で行い、DBでも長さ制限をかける
