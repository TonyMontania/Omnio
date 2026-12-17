export type SpineRuntime = '3.8' | '4.0' | '4.1' | '4.2'

export function spineRuntimeOf(header: Uint8Array): SpineRuntime | undefined {
  const text = Array.from(header.subarray(0, 96), (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ' ')).join('')
  const m = /\b([34])\.(\d)\.\d+/.exec(text)
  if (!m) return undefined
  const v = `${m[1]}.${m[2]}`
  return v === '3.8' || v === '4.0' || v === '4.1' || v === '4.2' ? v : undefined
}

async function startOf(r: Response, want: number): Promise<Uint8Array> {
  const reader = r.body?.getReader()
  if (!reader) return new Uint8Array(await r.arrayBuffer())
  const parts: Uint8Array[] = []
  let size = 0
  while (size < want) {
    const { value, done } = await reader.read()
    if (value) { parts.push(value); size += value.length }
    if (done) break
  }
  void reader.cancel().catch(() => {})
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

export async function detectSpineRuntime(skelUrl: string): Promise<SpineRuntime> {
  let r = await fetch(skelUrl, { headers: { Range: 'bytes=0-95' } })
  if (!r.ok) throw new Error(`The model isn't there (${r.status})`)
  let first = await startOf(r, 96)
  if (first.length < 16) {
    r = await fetch(skelUrl, { cache: 'reload' })
    if (!r.ok) throw new Error(`The model isn't there (${r.status})`)
    first = await startOf(r, 96)
  }
  const v = spineRuntimeOf(first)
  if (!v) throw new Error('This model\'s Spine version isn\'t supported')
  return v
}

export const atlasIsPremultiplied = (atlas: string) => /^\s*pma\s*:\s*true\s*$/im.test(atlas)

export function atlasTextureUrls(atlasUrl: string, atlas: string): Record<string, string> {
  const dir = atlasUrl.slice(0, atlasUrl.lastIndexOf('/') + 1)
  const out: Record<string, string> = {}
  for (const m of atlas.matchAll(/^([^:\r\n]+\.(?:png|jpe?g|webp))\s*$/gim)) {
    const name = m[1].trim()
    const safe = name.split('/').map(encodeURIComponent).join('/')
    if (safe !== name) out[dir + name] = dir + safe
  }
  return out
}

const errorText = (msg: string) => {
  const doc = new DOMParser().parseFromString(msg.split(/<br\s*\/?>/i)[0], 'text/html')
  return (doc.body.textContent ?? msg).replace(/^Error:\s*/, '').trim()
}

export interface SpineModel {
  animations: string[]
  setAnimation(name: string, loop: boolean): void
  react(name: string, then: string): void
  dispose(): void
}

interface Options {
  skel: string
  atlas: string
  background?: string
  backgroundArea?: { x: number; y: number; width: number; height: number }
  atlasText?: string
}

interface AnyPlayer {
  skeleton?: { data: { animations: { name: string }[] } } | null
  animationState?: {
    setAnimation(track: number, name: string, loop: boolean): unknown
    addAnimation(track: number, name: string, loop: boolean, delay: number): unknown
  } | null
  setAnimation(name: string, loop?: boolean): unknown
  play?: () => void
  dispose?: () => void
  stopRequestAnimationFrame?: boolean
}
type PlayerClass = new (parent: HTMLElement, config: Record<string, unknown>) => AnyPlayer

async function playerClass(v: SpineRuntime): Promise<PlayerClass> {
  switch (v) {
    case '3.8': {
      const [m] = await Promise.all([import('../vendor/spine-player-3.8/spine-player.js'), import('../vendor/spine-player-3.8/spine-player.css')])
      return m.default.SpinePlayer as unknown as PlayerClass
    }
    case '4.0': {
      const [m] = await Promise.all([import('spine-player-40'), import('spine-player-40/dist/spine-player.css')])
      return m.SpinePlayer as unknown as PlayerClass
    }
    case '4.1': {
      const [m] = await Promise.all([import('spine-player-41'), import('spine-player-41/dist/spine-player.css')])
      return m.SpinePlayer as unknown as PlayerClass
    }
    default: {
      const [m] = await Promise.all([import('@esotericsoftware/spine-player'), import('@esotericsoftware/spine-player/dist/spine-player.css')])
      return m.SpinePlayer as unknown as PlayerClass
    }
  }
}

export async function playSpine(v: SpineRuntime, parent: HTMLElement, o: Options): Promise<SpineModel> {
  const Player = await playerClass(v)
  return new Promise((resolve, reject) => {
    let player: AnyPlayer | null = null
    const model = (): SpineModel => ({
      animations: player?.skeleton?.data.animations.map((a) => a.name) ?? [],
      setAnimation: (name, loop) => { player?.setAnimation(name, loop); player?.play?.() },
      react: (name, then) => {
        const state = player?.animationState
        if (!state) return
        state.setAnimation(0, name, false)
        state.addAnimation(0, then, true, 0)
        player?.play?.()
      },
      dispose: () => {
        if (!player) return
        if (player.dispose) player.dispose()
        else player.stopRequestAnimationFrame = true
        player = null
        parent.replaceChildren()
      },
    })
    player = new Player(parent, {
      ...(v === '3.8' ? { skelUrl: o.skel } : { binaryUrl: o.skel }),
      atlasUrl: o.atlas,
      showControls: false,
      showLoading: false,
      premultipliedAlpha: o.atlasText ? atlasIsPremultiplied(o.atlasText) : false,
      ...(o.atlasText ? { rawDataURIs: atlasTextureUrls(o.atlas, o.atlasText) } : {}),
      alpha: true,
      backgroundColor: '#00000000',
      preserveDrawingBuffer: false,
      ...(o.background ? { backgroundImage: { url: o.background, ...o.backgroundArea } } : {}),
      ...(o.background && o.backgroundArea ? { viewport: { ...o.backgroundArea, padLeft: 0, padRight: 0, padTop: 0, padBottom: 0 } } : {}),
      success: () => resolve(model()),
      error: (_p: unknown, msg: string) => { model().dispose(); reject(new Error(errorText(msg))) },
    })
  })
}
