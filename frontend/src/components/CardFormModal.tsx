import { useState } from 'react'
import type { FormEvent } from 'react'
import type { CardInput, Priority } from '../types/board'

// 画面設計書 S-02(カード入力モーダル)と、7章のメッセージ定義(M-01、M-03)に対応する。
const MESSAGE_TITLE_REQUIRED = 'タイトルを入力してください' // M-01
const MESSAGE_SAVE_FAILED = '保存できませんでした。もう一度お試しください' // M-03

// 文字数の上限(データ設計書 4.2)。サーバー側でも同じ上限を検査している。
const TITLE_MAX = 50
const DESCRIPTION_MAX = 500

const PRIORITIES: Priority[] = ['高', '中', '低']

type Props = {
  /** 保存を押したときの処理。失敗したら例外を投げる(その場合、モーダルは開いたままエラーを出す) */
  onSubmit: (input: CardInput) => Promise<void>
  /** キャンセルを押したとき */
  onCancel: () => void
}

function CardFormModal({ onSubmit, onCancel }: Props) {
  // 入力欄の値を、React の state で持つ(入力するたびに state が更新され、画面と一致する)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<Priority>('中') // 追加時の初期値は「中」
  const [dueDate, setDueDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  // 送信中。この間は保存ボタンを押せなくして、二重登録(同じカードが2枚できる)を防ぐ
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // フォームの標準の動き(ページの再読み込み)を止める
    event.preventDefault()

    // 画面側の入力チェック。空白だけのタイトルも、空として扱う
    if (title.trim() === '') {
      setError(MESSAGE_TITLE_REQUIRED)
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        // 空欄は「なし」を表す null にして送る
        description: description === '' ? null : description,
        priority,
        dueDate: dueDate === '' ? null : dueDate,
      })
      // 成功したときは、呼び出し側がモーダルを閉じる
    } catch {
      setError(MESSAGE_SAVE_FAILED)
      setSubmitting(false)
    }
  }

  return (
    // 画面全体を覆う暗い背景(オーバーレイ)。モーダルを画面の上に重ねて見せる
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-[28rem] rounded-lg bg-white p-6 shadow-lg"
        aria-labelledby="card-form-title"
      >
        <h2 id="card-form-title" className="mb-4 text-lg font-bold">
          カードを追加
        </h2>

        <label className="mb-3 block text-sm font-bold">
          タイトル <span className="text-red-600">*</span>
          <input
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded border border-gray-300 p-2 font-normal"
            autoFocus
          />
        </label>

        <label className="mb-3 block text-sm font-bold">
          説明文
          <textarea
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded border border-gray-300 p-2 font-normal"
          />
        </label>

        <label className="mb-3 block text-sm font-bold">
          優先度 <span className="text-red-600">*</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="mt-1 block w-full rounded border border-gray-300 p-2 font-normal"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="mb-4 block text-sm font-bold">
          期限
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="mt-1 block w-full rounded border border-gray-300 p-2 font-normal"
          />
        </label>

        {error && (
          <p role="alert" className="mb-3 text-sm font-bold text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-gray-700 px-4 py-2 text-sm text-white hover:bg-gray-600 disabled:opacity-50"
          >
            {submitting ? '保存中...' : '保存'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CardFormModal
