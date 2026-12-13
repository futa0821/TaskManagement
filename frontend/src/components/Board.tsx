import { useEffect, useState } from 'react'
import { createCard, fetchCards, fetchColumns } from '../api/client'
import type { Card, CardInput, Column as ColumnType } from '../types/board'
import CardFormModal from './CardFormModal'
import Column from './Column'

function Board() {
  const [columns, setColumns] = useState<ColumnType[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // カード入力モーダルを開いているか
  const [modalOpen, setModalOpen] = useState(false)

  // 画面が表示されたときに1回だけ、列とカードをまとめて取得する
  useEffect(() => {
    let cancelled = false
    Promise.all([fetchColumns(), fetchCards()])
      .then(([columnList, cardList]) => {
        if (cancelled) return
        setColumns(columnList)
        setCards(cardList)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : '取得に失敗しました')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // モーダルの保存を押したときの処理。失敗(例外)はモーダル側で受け取り、メッセージを出す
  async function handleCreate(input: CardInput) {
    const created = await createCard(input)
    // サーバーは、新しいカードを未着手の一番上(position が最小)に入れる。
    // 一覧の先頭に足せば、画面でも同じ位置に出る(取得し直さないので、通信が1回で済む)
    setCards((current) => [created, ...current])
    setModalOpen(false)
  }

  if (loading) return <p className="p-6">読み込み中...</p>
  if (error) return <p className="p-6 text-red-600">エラー: {error}</p>

  return (
    <div className="flex items-start gap-4 p-6">
      {columns.map((column, index) => (
        <Column
          key={column.id}
          column={column}
          cards={cards.filter((card) => card.columnId === column.id)}
          // 列は表示順で届く。先頭(未着手)の列にだけ、追加ボタンを付ける
          onAddClick={index === 0 ? () => setModalOpen(true) : undefined}
        />
      ))}
      {modalOpen && (
        <CardFormModal onSubmit={handleCreate} onCancel={() => setModalOpen(false)} />
      )}
    </div>
  )
}

export default Board
