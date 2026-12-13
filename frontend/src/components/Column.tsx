import type { Card, Column as ColumnType } from '../types/board'
import CardItem from './CardItem'

type Props = {
  column: ColumnType
  cards: Card[]
  /** 渡したときだけ「+ カードを追加」ボタンを出す(画面設計書:未着手列の上だけ) */
  onAddClick?: () => void
}

function Column({ column, cards, onAddClick }: Props) {
  return (
    <section className="flex w-80 flex-col gap-3 rounded-lg bg-[#c5d3e6] p-3">
      <h2 className="font-bold">
        {column.name}
        <span className="ml-2 text-sm font-normal text-gray-600">({cards.length})</span>
      </h2>
      {onAddClick && (
        <button
          type="button"
          onClick={onAddClick}
          className="rounded bg-white/60 px-3 py-2 text-left text-sm hover:bg-white"
        >
          + カードを追加
        </button>
      )}
      {cards.map((card) => (
        <CardItem key={card.id} card={card} />
      ))}
    </section>
  )
}

export default Column
