# TaskManagement フロントエンド

React で作る、カンバンボードの画面です。バックエンドの API からカードと列を取得して、3 列(未着手 / 作業中 / 完了)のボードとして表示します。未着手の列から**カードを追加**できます。編集・削除、ドラッグ操作、並べ替えは、これから作ります。

全体の説明は、リポジトリ直下の [README.md](../README.md) を参照してください。

## 技術

| 項目 | 内容 |
|---|---|
| ライブラリ | React 19.3.1 |
| 言語 | TypeScript 6.0.3 |
| ビルドツール | Vite 8.4.0(@vitejs/plugin-react 6.3.0) |
| スタイル | Tailwind CSS 4.3.5(@tailwindcss/vite 4.3.5) |
| 文法チェック | ESLint 10.16.0(typescript-eslint 8.74.0) |
| 実行環境 | Node.js 26.13.1、npm 11.20.0 |
| API 通信 | ブラウザ標準の `fetch`(追加のライブラリなし) |

まだ導入していないもの(dnd-kit、Vitest、Prettier)と、選定理由は [技術スタック](../docs/tech-stack.md) にあります。

## 事前準備

- Node.js(LTS)をインストールしておく。`node -v` と `npm -v` で、バージョンが表示されれば OK。
- PowerShell で `npm` が「スクリプトの実行が無効」というエラーになるときは、次を 1 回だけ実行する。

  ```powershell
  Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```

## 使い方

`frontend/` フォルダで実行します。

| やりたいこと | コマンド |
|---|---|
| ライブラリを入れる(初回だけ) | `npm install` |
| 開発サーバーを起動する | `npm run dev` |
| 文法チェックをする | `npm run lint` |
| 型チェックと、本番用のビルドをする | `npm run build` |
| ビルドした結果を確認する | `npm run preview` |
| サーバーを止める | ターミナルで `Ctrl + C` |

`npm run dev` のあと、ブラウザで http://localhost:5173/ を開きます。コードを保存すると、画面が自動で更新されます(ホットリロード)。

## ポートと proxy

- **ポートは 5173 に固定**しています(`vite.config.ts` の `port: 5173`、`strictPort: true`)。5173 が使用中のときは、別のポートへ移らず、エラーで止まります。
- `/api` への通信は、Vite がバックエンド(`http://localhost:8080`)へ中継します(proxy)。ブラウザからは同じ 5173 番への通信に見えるため、CORS の設定は要りません。
- バックエンド(8080)と DB を先に起動しておく必要があります。手順は [README.md](../README.md) の「起動手順」を参照してください。

## 画面のしくみ

```
App
├─ Header                    画面上部のヘッダー
└─ Board                     列とカードを API から取得し、列ごとに振り分ける。追加の保存もここ
   ├─ Column(列ごとに 1 つ)   列の名前と件数、カードの並び。未着手列だけ「+ カードを追加」ボタン
   │  └─ CardItem(カードごと)  優先度の色、タイトル、期限
   └─ CardFormModal           カード追加の入力モーダル(ボタンを押したときだけ表示)
```

1. 画面を開くと、`Board` が `fetchColumns()` と `fetchCards()` を呼び、列とカードをまとめて取得する。
2. 取得中は「読み込み中...」、失敗したときは「エラー: ...」を表示する。
3. カードは、`columnId` が一致する列に振り分けて表示する。

カードの追加:

1. 未着手列の「+ カードを追加」で `CardFormModal` を開く。入力欄は、タイトル(必須・50文字)、説明文(500文字)、優先度(初期値「中」)、期限。
2. タイトルが空(空白だけも含む)なら、通信せずに「タイトルを入力してください」と表示する(サーバー側にも同じチェックがある)。
3. 保存すると `createCard()` が `POST /api/cards` を呼ぶ。送信中は保存ボタンを押せない(二重登録の防止)。
4. 成功したら、返ってきたカードを**未着手列の先頭に足して**、モーダルを閉じる(一覧を取り直さない)。失敗したら、モーダルを開いたまま「保存できませんでした。もう一度お試しください」を表示する。

表示のルール(画面設計書の S-01 に沿う):

| 項目 | 表示 |
|---|---|
| 優先度 | カードの左端の色と、【高】【中】【低】の文字(高=赤、中=黄、低=緑) |
| 期限 | `月/日` で表示。期限なしは「なし」 |
| 期限切れ | 期限が昨日以前なら赤字(期限当日は赤字にしない) |
| 列の背景 | `#c5d3e6`(列の見出しの横に、カードの件数を表示) |

## フォルダ構成

```
frontend/
├─ index.html              画面の入口の HTML
├─ vite.config.ts          Vite の設定(Tailwind、proxy、ポート固定)
├─ eslint.config.js        ESLint の設定
├─ package.json            使うライブラリと、npm のコマンド(scripts)
├─ package-lock.json       入っているライブラリの正確なバージョンの記録(コミットする)
├─ tsconfig*.json          TypeScript の設定
├─ public/
│  └─ favicon.svg          ブラウザのタブのアイコン
└─ src/
   ├─ main.tsx             起動(画面を index.html に組み込む)
   ├─ App.tsx              画面全体(Header と Board を並べる)
   ├─ index.css            Tailwind の読み込み(`@import "tailwindcss";`)
   ├─ types/board.ts       Column / Card / CardInput の型(Column・Card はバックエンドの DTO と同じ形)
   ├─ api/client.ts        API の呼び出し(fetchColumns / fetchCards / createCard)。URL はここにまとめる
   └─ components/          Header / Board / Column / CardItem / CardFormModal
```

## 型とバックエンドの対応

`src/types/board.ts` の型は、バックエンドの DTO(`ColumnResponse`、`CardResponse`)と同じ形です。バックエンドの返す項目を変えたときは、この型も合わせて直します。

| 型 | バックエンドの DTO | API |
|---|---|---|
| `Column` | `ColumnResponse` | `GET /api/columns` |
| `Card` | `CardResponse` | `GET /api/cards`、`POST /api/cards` の応答 |
| `CardInput` | `CardCreateRequest` | `POST /api/cards` で送る4項目(タイトル・説明文・優先度・期限) |
