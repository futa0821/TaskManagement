// バックエンドの DTO(ColumnResponse / CardResponse)と同じ形を、TypeScript に教える型定義。
// 形がずれると、画面に出す前に TypeScript が間違いを教えてくれる。

/** カンバンの列(未着手 / 作業中 / 完了)。GET /api/columns の1件分 */
export type Column = {
  id: number
  name: string
  displayOrder: number
}

/** 優先度。バックエンドは「高」「中」「低」の文字を返す */
export type Priority = '高' | '中' | '低'

/**
 * カードを登録するときに送るデータ。POST /api/cards のリクエストボディ(バックエンドの CardCreateRequest と同じ形)。
 * id・列・並び順・日時は、サーバーが決めるので送らない。
 */
export type CardInput = {
  title: string
  description: string | null
  priority: Priority
  /** 期限。"2026-11-29" の形の日付文字列。期限なしは null */
  dueDate: string | null
}

/** カード(タスク)。GET /api/cards の1件分 */
export type Card = {
  id: number
  columnId: number
  columnName: string
  title: string
  description: string | null
  priority: Priority
  /** 期限。"2026-11-29" の形の日付文字列。期限なしは null */
  dueDate: string | null
  position: number
  placedAt: string
  createdAt: string
  updatedAt: string
}
