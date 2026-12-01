import type { Card, Column as ColumnType } from '../types/board'
import CardItem from './CardItem'

type Props = {
  column: ColumnType
  cards: Card[]
}

function Column({ column, cards }: Props) {
  return (
    <section className="flex w-80 flex-col gap-3 rounded-lg bg-[#c5d3e6] p-3">
      <h2 className="font-bold">
        {column.name}
        <span className="ml-2 text-sm font-normal text-gray-600">({cards.length})</span>
      </h2>
      {cards.map((card) => (
        <CardItem key={card.id} card={card} />
      ))}
    </section>
  )
}

export default Column
