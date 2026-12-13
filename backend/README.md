# TaskManagement バックエンド

Spring Boot で作るバックエンドです。PostgreSQL(Docker)に接続し、カード・列を取得する REST API(GET)と、カードを登録する REST API(POST)があります。画面はありません。

## 技術

| 項目 | 内容 |
|---|---|
| 言語 | Java 25 |
| フレームワーク | Spring Boot 4.1.2 |
| ビルドツール | Gradle 9.8.2(Gradle Wrapper を同梱。別途インストール不要) |
| 依存関係 | Spring Web、Spring Data JPA、Validation、PostgreSQL ドライバ |
| DB | PostgreSQL 17(リポジトリ直下の `docker-compose.yml` で起動) |
| 設定ファイル | `src/main/resources/application.yml` |

## 事前準備

1. Java 25(JDK)をインストールしておく。複数の Java が入っている場合は、`JAVA_HOME` で Java 25 を指定する(そのターミナルを閉じるまで有効)。

   ```powershell
   $env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-25.0.5.8-hotspot"
   $env:Path = "$env:JAVA_HOME\bin;$env:Path"
   java -version   # 25 と表示されればOK
   ```

2. Docker Desktop を起動し、リポジトリ直下で DB を起動する。

   ```powershell
   docker compose up -d
   ```

## 使い方

`backend/` フォルダで実行する。

| やりたいこと | コマンド |
|---|---|
| テストを実行する | `.\gradlew.bat test` |
| サーバーを起動する | `.\gradlew.bat bootRun` |
| サーバーを止める | ターミナルで `Ctrl + C` |

初回は Gradle 本体と部品のダウンロードのため、数分かかる。

## API

| メソッドと URL | 内容 |
|---|---|
| `GET /api/columns` | 列の一覧(表示順) |
| `GET /api/cards` | カードの一覧(列の表示順 → `position` 昇順 → `id` 降順)。`?columnId=2` で列を絞り込める |
| `GET /api/cards/{id}` | カード1件。存在しない ID は 404 |
| `POST /api/cards` | カードを登録する。成功は **201 Created**(`Location` ヘッダーに、作ったカードの URL)。入力が不正なら **400** |

### カードの登録(`POST /api/cards`)

受け取る項目は、次の4つだけ。ID・列・`position`・作成日時は、サーバーが決める。

| 項目 | 必須 | ルール |
|---|---|---|
| `title` | 必須 | 空白だけは不可。50文字以内 |
| `description` | 任意 | 500文字以内 |
| `priority` | 任意 | `高` / `中` / `低` のどれか。省略すると `中` |
| `dueDate` | 任意 | `2026-12-31` の形式の日付 |

- 登録先は、表示順が先頭の列(未着手)の**一番上**。`position` は、その列の最小値 - 1(列が空なら 1)。0 や負の数になってよい。
- 入力チェックは、画面とサーバーの両方で行う。サーバー側のチェックは、API が画面を通さず直接呼ばれても、データを守るために必要。

## 動作確認

1. DB を起動し(`docker compose up -d`)、サーバーを起動する(`.\gradlew.bat bootRun`)。
2. 別のターミナルで、次を実行する(ブラウザのアドレス欄に URL を入れても確認できる)。

   ```powershell
   curl.exe http://localhost:8080/api/columns
   curl.exe http://localhost:8080/api/cards
   curl.exe "http://localhost:8080/api/cards?columnId=2"
   curl.exe http://localhost:8080/api/cards/1
   curl.exe http://localhost:8080/api/cards/9999   # 404 になる
   ```

3. 登録(POST)を確認する。PowerShell 5.1 では、`-d` に JSON を直接書くと、引用符が崩れることがある。**JSON をファイルに書いて渡す**と確実。

   `body.json`(UTF-8 で保存)の中身:

   ```json
   {"title": "動作確認", "priority": "高", "dueDate": "2026-12-31"}
   ```

   ```powershell
   curl.exe -i -X POST http://localhost:8080/api/cards -H "Content-Type: application/json" --data-binary "@body.json"
   ```

   - 成功: `HTTP/1.1 201`(新しいカードの JSON が返る)
   - `title` を空(`""`)にしたファイルを渡すと、`HTTP/1.1 400` になり、DB には入らない。
   - 登録したカードは、バックエンドを再起動しても残る(下の `data.sql` を参照)。

## テストデータ(`data.sql`)

- `src/main/resources/data.sql` に、列3件とカード10枚の初期データがある。
- **アプリを起動するたびに自動で実行される**(`spring.sql.init.mode: always`)。
- ただし、**列が1件もないとき(初回)だけ**データを入れる。2回目以降の起動では何もしない(同じ処理を何回実行しても結果が同じ = 冪等)。そのため、**画面から登録したカードは、再起動しても消えない**。
- 初期データに戻したいときは、DB のボリュームごと作り直す(`docker compose down -v` のあと `docker compose up -d`)。**登録したデータも、すべて消える**。
- 本番では、`data.sql` のような自動投入は使わず、Flyway のような変更履歴を管理する道具を使う(今後の予定)。

## 自動テストのデータ(`test-data.sql`)

- `src/test/resources/test-data.sql` に、テスト専用のデータ(全データを消してから、列3件とカード10枚)がある。
- `CardControllerTest` が、各テストの直前に `@Sql` で実行する。`@Transactional` により、テストが終わると元に戻る(ロールバック)。
- そのため、**自動テスト(`.\gradlew.bat test`)は、開発用 DB のデータに左右されない。テストを実行しても、開発用 DB のデータは消えない**。

## フォルダ構成

```
backend/
├─ build.gradle        ビルドの設定(使う部品、Javaのバージョンなど)
├─ settings.gradle     プロジェクト名の設定
├─ gradlew(.bat)       Gradle Wrapper(Gradleを自動で用意して実行する)
├─ gradle/wrapper/     Gradle Wrapper の設定
└─ src/
   ├─ main/java/com/example/taskmanagement/
   │  ├─ TaskmanagementApplication.java   起動クラス
   │  ├─ controller/   API の窓口(URL と処理を結びつける)
   │  ├─ service/      処理の手順(Entity から DTO への詰め替えもここ)
   │  ├─ repository/   DB から取り出す係
   │  ├─ entity/       DB のテーブルに対応するクラス
   │  ├─ dto/          API で返す形・受け取る形のクラス(入力チェックのルールもここ)
   │  └─ exception/    例外と、404 などへの変換
   ├─ main/resources/
   │  ├─ application.yml   アプリの設定
   │  └─ data.sql          初期データ(列が空の初回だけ入れる)
   └─ test/
      ├─ java/...          自動テスト(Repository の DB テスト、API のテスト)
      └─ resources/test-data.sql   テスト専用のデータ
```

## 今後の予定

- カードの編集・削除(UPDATE / DELETE)の API(追加の POST は実装済み)
