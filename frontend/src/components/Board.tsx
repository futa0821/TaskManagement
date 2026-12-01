import { useEffect, useState } from 'react'
import { fetchCards, fetchColumns } from '../api/client'
import type { Card, Column as ColumnType } from '../types/board'
import Column from './Column'

function Board() {
  const [columns, setColumns] = useState<ColumnType[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  if (loading) return <p className="p-6">読み込み中...</p>
  if (error) return <p className="p-6 text-red-600">エラー: {error}</p>

  return (
    <div className="flex items-start gap-4 p-6">
      {columns.map((column) => (
        <Column
          key={column.id}
          column={column}
          cards={cards.filter((card) => card.columnId === column.id)}
        />
      ))}
    </div>
  )
}

export default Board
