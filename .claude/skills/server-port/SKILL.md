---
name: server-port
description: TaskManagement のバックエンド(Spring Boot)やフロントエンド(Vite)のサーバーを起動・再起動・動作確認するときに必ず使う。ポートは backend=8080、frontend=5173 に固定で、競合したら別ポートへ逃げずに、使用中のプロセスを特定して停止し、指定ポートで起動し直す。「サーバーを起動して」「動作確認して」「bootRun」「npm run dev」「ポートが使用中」「address already in use」「5174 で起動した」などの場面では、明示的に頼まれなくても使うこと。
---

# サーバー起動時のポート固定ルール

## なぜ固定するのか
フロントの Vite は `/api` を `localhost:8080` に中継する(proxy)。バックエンドやフロントが別のポートで立ち上がると、通信先が合わず、画面にデータが出ない。
「動いているのに画面が空」という状態になり、原因の切り分けにも時間がかかる。だから一時的にでも別ポートで起動しない。

| 対象 | 固定ポート | 競合したときの挙動 |
|---|---|---|
| backend (Spring Boot) | **8080** | 起動に失敗して止まる |
| frontend (Vite) | **5173** | 黙って 5174 などに移る(特に注意) |

## 禁止すること
- `--port`、`--port=...`、`-Dserver.port=...`、`SERVER_PORT=...` などでポートを変えて起動する
- Vite が 5174 などに移ったまま、動作確認を続ける
- `application.yml` や `vite.config.ts` のポートを、競合を避けるために書き換える

## 手順(起動の前に毎回)

1. **使用中か調べる**(PowerShell)
   ```powershell
   Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
     ForEach-Object { "PID " + $_.OwningProcess + " : " + (Get-Process -Id $_.OwningProcess).ProcessName }
   ```
   5173 も同様に調べる。何も出なければ空いている。

2. **使用中なら、止める前にユーザーへ報告する**
   「ポート◯◯は PID ◯◯(プロセス名 ◯◯)が使用中です。停止して、指定ポートで起動し直します」と、事実を短く伝える。
   プロセス名が java / node 以外(ブラウザ、Docker など)のときは、巻き込む影響が大きいので、特に目立つように伝える。

3. **そのプロセスを停止する**
   ```powershell
   Stop-Process -Id <PID>
   ```
   停止後に、手順1をもう一度実行して、ポートが空いたことを確認する。

4. **指定ポートで起動する**(ポートの指定はしない。既定のまま)
   - backend: `cd backend; .\gradlew.bat bootRun`
   - frontend: `cd frontend; npm run dev`
   起動はバックグラウンドで行い、ログを見て「Started ...」や「Local: http://localhost:5173/」を確認する。

5. **起動後に確認する**
   手順1のコマンドで、8080 と 5173 で待ち受けていることを確かめる。
   Vite のログに `5173` 以外のポートが出ていたら失敗とみなし、手順2〜に戻る。
   なお `frontend/vite.config.ts` には `strictPort: true` を入れてある。5173 が使用中だと、Vite は別ポートへ移らず `Port 5173 is already in use` というエラーで止まる。これも「競合」なので、手順2〜に進む。
   `Stop-Process` は、権限設定で「実行のたびに確認」になっている。確認画面が出たら、手順2で報告したプロセスであることをユーザーに見てもらってから許可してもらう。

## 作業が終わってサーバーを止めるとき
`npm run dev` は「npm → cmd.exe → node(Vite)」の 3 段で動く。外側の npm だけ止めても、本物の Vite(node)が残り、5173 を使い続ける。

1. 手順1のコマンドで、8080 と 5173 を使っている PID とプロセス名を調べる。
2. **プロセス名が node / java であることを確認してから**、その PID を `Stop-Process` で止める。
   PID は使い回されるため、名前を見ずに止めない(例: `vmms.exe` は Windows の仮想マシン管理サービスで、止めてはいけない)。
3. 手順1をもう一度実行し、ポートが空いたことを確認する。

## 「Found another Vite dev process (PID ...)」で起動できないとき
- 原因: 前回の Vite が強制終了され、`frontend/node_modules/.vite/lock/` に古い PID が残っている。Windows が PID を別のプログラムに使い回すと、Vite は「まだ動いている」と勘違いして起動を断る。
- 確認: エラーに出た PID のプロセス名を調べる(`Get-Process -Id <PID>`)。node でなければ、古いロック。
- 対処: `frontend/node_modules/.vite/lock/` フォルダを削除する(ユーザーに確認してから)。そのあと、手順1から起動し直す。**エラーに出た PID のプロセスを止めてはいけない**(無関係なプロセスの可能性が高い)。

## 停止できないとき
`Stop-Process` が権限設定で拒否された場合や、停止に失敗した場合は、**別ポートで逃げずに作業を止める**。
次を、ユーザーに報告する。
- どのポートを、どのプロセス(PID・名前)が使っているか
- 止められなかった理由(エラーメッセージ)
- ユーザーが自分で止めるときのコマンド例

## 範囲外
DB(PostgreSQL、5432)は Docker Compose で管理している。このスキルの対象ではない。
