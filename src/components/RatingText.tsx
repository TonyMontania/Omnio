import { useRatingScale, ratingText } from '../app/ratingScale'
import { StarRatingDisplay } from '../StarRating'

export default function RatingText({ value, categoryId, stars }: { value: number; categoryId?: string; stars?: boolean }) {
  const scale = useRatingScale(categoryId)
  if (stars && (scale === 'half' || scale === 'whole')) return <StarRatingDisplay value={value} />
  return <>{ratingText(value, scale)}</>
}
