// Spine 3.8's player, as the official spine-ts build ships it (one
// script that fills a `spine` namespace); only what Omnio uses is typed.

export interface Player38 {
  skeleton: { data: { animations: { name: string }[] } } | null
  animationState: {
    setAnimation(track: number, name: string, loop: boolean): unknown
    addAnimation(track: number, name: string, loop: boolean, delay: number): unknown
  } | null
  setAnimation(name: string, loop?: boolean): void
  stopRequestAnimationFrame?: boolean
}

declare const spine: {
  SpinePlayer: new (parent: HTMLElement, config: Record<string, unknown>) => Player38
}
export default spine
