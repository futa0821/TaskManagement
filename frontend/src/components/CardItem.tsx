import type { Card, Priority } from '../types/board'

// 優先度ごとの色(docs/screen-design.md S-01: 高=赤、中=黄、低=緑)
const PRIORITY_BORDER: Record<Priority, string> = {
  高: 'border-l-red-500',
  中: 'border-l-yellow-400',
  低: 'border-l-green-500',
}

const PRIORITY_TEXT: Record<Priority, string> = {
  高: 'text-red-600',
  中: 'text-yellow-600',
  低: 'text-green-600',
}

/** "2026-11-29" を年月日の数字に分ける(タイムゾーンのずれを避けるため、Date に直接渡さない) */
function parseDate(value: string): { year: number; month: number; day: number } {
  const [year, month, day] = value.split('-').map(Number)
  return { year, month, day }
}

/** 期限が今日より前なら true(今日が期限の場合は、期限切れではない) */
function isOverdue(dueDate: string): boolean {
  const { year, month, day } = parseDate(dueDate)
  const due = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due < today
}

type Props = {
  card: Card
}

function CardItem({ card }: Props) {
  const overdue = card.dueDate !== null && isOverdue(card.dueDate)
  const dueLabel = card.dueDate
    ? `${parseDate(card.dueDate).month}/${parseDate(card.dueDate).day}`
    : 'なし'

  return (
    <div
      className={`rounded border-l-8 bg-white p-3 shadow ${PRIORITY_BORDER[card.priority]}`}
    >
      <p className="text-sm font-bold">
        <span className={PRIORITY_TEXT[card.priority]}>【{card.priority}】</span>
        {card.title}
      </p>
      <p className={`mt-1 text-xs ${overdue ? 'font-bold text-red-600' : 'text-gray-600'}`}>
        期限: {dueLabel}
      </p>
    </div>
  )
}

export default CardItem
