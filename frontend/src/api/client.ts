import type { Card, CardInput, Column } from '../types/board'

// API を呼び出す処理を、このファイルにまとめる。
// URL を変えたくなったときに、直す場所が1か所で済む。
// 先頭が /api なのは、Vite の proxy(vite.config.ts)がバックエンド(8080)へ中継するため。
const BASE_URL = '/api'

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`)
  if (!response.ok) {
    // 404 や 500 など。呼び出し側の catch で画面にエラーを出せるように、例外にする
    throw new Error(`API エラー: ${path} (ステータス ${response.status})`)
  }
  return (await response.json()) as T
}

/** 列の一覧を取得する(表示順) */
export function fetchColumns(): Promise<Column[]> {
  return getJson<Column[]>('/columns')
}

/** カードの一覧を取得する */
export function fetchCards(): Promise<Card[]> {
  return getJson<Card[]>('/cards')
}

/**
 * カードを登録する(POST /api/cards)。成功すると、サーバーが作ったカード(id などが入ったもの)を返す。
 * GET と違い、送るデータを body に JSON 文字列で入れ、「JSON を送る」ことを Content-Type で伝える。
 */
export async function createCard(input: CardInput): Promise<Card> {
  const response = await fetch(`${BASE_URL}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) {
    // 400(入力が不正)や 500 など。呼び出し側(モーダル)の catch で、画面にエラーを出す
    throw new Error(`API エラー: POST /cards (ステータス ${response.status})`)
  }
  return (await response.json()) as Card
}
