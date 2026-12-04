// Animated models are Spine skeletons, and each game exports them with
// its own Spine version: Arknights 3.8, NIKKE 4.0 and 4.1, Make Drama
// 4.2. A skeleton only loads in its own version's player, so the version
// is read off the file's first bytes and that player is loaded (once, on
// first use). Every player is driven the same way from here.

export type SpineRuntime = '3.8' | '4.0' | '4.1' | '4.2'

/** The Spine version a binary skeleton (".skel") was exported with: its header names it. */
export function spineRuntimeOf(header: Uint8Array): SpineRuntime | undefined {
  const text = Array.from(header.subarray(0, 96), (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ' ')).join('')
  const m = /\b([34])\.(\d)\.\d+/.exec(text)
  if (!m) return undefined
  const v = `${m[1]}.${m[2]}`
  return v === '3.8' || v === '4.0' || v === '4.1' || v === '4.2' ? v : undefined
}

export async function detectSpineRuntime(skelUrl: string): Promise<SpineRuntime> {
  const r = await fetch(skelUrl, { headers: { Range: 'bytes=0-95' } })
  if (!r.ok) throw new Error(`The model isn't there (${r.status})`)
  // Only the start is needed, even where the server sends the whole file.
  const reader = r.body?.getReader()
  const first = reader ? (await reader.read()).value : new Uint8Array(await r.arrayBuffer())
  void reader?.cancel().catch(() => {})
  const v = first ? spineRuntimeOf(first) : undefined
  if (!v) throw new Error('This model\'s Spine version isn\'t supported')
  return v
}

/** Whether an atlas says its textures are premultiplied ("pma:true"). */
export const atlasIsPremultiplied = (atlas: string) => /^\s*pma\s*:\s*true\s*$/im.test(atlas)

/**
 * The players open an atlas's pictures by name next to it, as written, so
 * a name with "#" in it (some Arknights skins) loses its end. These point
 * each such name to its encoded address.
 */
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

/** A player's error is HTML with the details after a break: its first line. */
const errorText = (msg: string) => {
  const el = document.createElement('div')
  el.innerHTML = msg.split(/<br\s*\/?>/i)[0]
  return (el.textContent ?? msg).replace(/^Error:\s*/, '').trim()
}

export interface SpineModel {
  /** Every animation the skeleton has, in its order. */
  animations: string[]
  setAnimation(name: string, loop: boolean): void
  /** Plays a one-off animation, then goes back to `then`. */
  react(name: string, then: string): void
  dispose(): void
}

interface Options {
  skel: string
  atlas: string
  background?: string
  /** The atlas's text, already read: its pictures' names are needed. */
  atlasText?: string
}

// The parts of every version's player used here.
interface AnyPlayer {
  skeleton?: { data: { animations: { name: string }[] } } | null
  animationState?: {
    setAnimation(track: number, name: string, loop: boolean): unknown
    addAnimation(track: number, name: string, loop: boolean, delay: number): unknown
  } | null
  setAnimation(name: string, loop?: boolean): unknown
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

/**
 * Plays a model inside `parent` with the player of its version. Resolves
 * once it's loaded; the player fits the model to the parent's size.
 */
export async function playSpine(v: SpineRuntime, parent: HTMLElement, o: Options): Promise<SpineModel> {
  const Player = await playerClass(v)
  return new Promise((resolve, reject) => {
    let player: AnyPlayer | null = null
    const model = (): SpineModel => ({
      animations: player?.skeleton?.data.animations.map((a) => a.name) ?? [],
      setAnimation: (name, loop) => { player?.setAnimation(name, loop) },
      react: (name, then) => {
        const state = player?.animationState
        if (!state) return
        state.setAnimation(0, name, false)
        state.addAnimation(0, then, true, 0)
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
      // 3.8 calls the binary skeleton "skelUrl", 4.x "binaryUrl".
      ...(v === '3.8' ? { skelUrl: o.skel } : { binaryUrl: o.skel }),
      atlasUrl: o.atlas,
      showControls: false,
      showLoading: false,
      premultipliedAlpha: o.atlasText ? atlasIsPremultiplied(o.atlasText) : false,
      ...(o.atlasText ? { rawDataURIs: atlasTextureUrls(o.atlas, o.atlasText) } : {}),
      alpha: true,
      backgroundColor: '#00000000',
      preserveDrawingBuffer: false,
      ...(o.background ? { backgroundImage: { url: o.background } } : {}),
      success: () => resolve(model()),
      error: (_p: unknown, msg: string) => { model().dispose(); reject(new Error(errorText(msg))) },
    })
  })
}
