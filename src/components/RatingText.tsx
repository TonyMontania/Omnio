// A rating as its library shows it: "★ 4.5", "9/10" or "90/100". With
// stars, the 5-star scales draw a row of stars instead of the number.

import { useRatingScale, ratingText } from '../app/ratingScale'
import { StarRatingDisplay } from '../StarRating'

export default function RatingText({ value, categoryId, stars }: { value: number; categoryId?: string; stars?: boolean }) {
  const scale = useRatingScale(categoryId)
  if (stars && (scale === 'half' || scale === 'whole')) return <StarRatingDisplay value={value} />
  return <>{ratingText(value, scale)}</>
}
