import {
  COLOR_HISTORY_KEY,
  addToHistory,
  type PickedColor,
} from "@workspace/tools/lib/color-picker-core"

/**
 * On-page eyedropper, injected on demand by lib/color-picker.ts (never loaded
 * on its own). The launcher first stores a screenshot of the visible tab in
 * `__latebroPickerData`; we sample pixels from that, so it works in Chrome and
 * Firefox without the EyeDropper API (which needs a click inside the page).
 */
export default defineUnlistedScript(async () => {
  const w = window as unknown as {
    __latebroPickerData?: string
    __latebroPickerActive?: boolean
    __latebroToolStop?: () => void
  }
  const dataUrl = w.__latebroPickerData
  delete w.__latebroPickerData
  if (!dataUrl || w.__latebroPickerActive) return
  w.__latebroPickerActive = true

  const img = new Image()
  img.src = dataUrl
  try {
    await img.decode()
  } catch {
    w.__latebroPickerActive = false
    return
  }
  const scale = img.width / window.innerWidth
  const shot = document.createElement("canvas")
  shot.width = img.width
  shot.height = img.height
  const sctx = shot.getContext("2d", { willReadFrequently: true })!
  sctx.drawImage(img, 0, 0)

  const host = document.createElement("div")
  host.style.cssText =
    "all:initial;position:fixed;inset:0;z-index:2147483647;cursor:crosshair"
  const root = host.attachShadow({ mode: "closed" })
  const GRID = 9
  const CELL = 12
  const size = GRID * CELL
  root.innerHTML = `<style>
    .loupe{position:fixed;width:${size}px;border:2px solid #fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 12px #0008;font:12px/1.4 ui-monospace,monospace;background:#111;color:#fff;pointer-events:none}
    .zoom{position:relative}
    .loupe canvas{display:block;width:${size}px;height:${size}px;image-rendering:pixelated}
    /* Marks the one pixel that a click or Enter will pick. */
    .cursor{position:absolute;left:${(size - CELL) / 2 - 1.5}px;top:${(size - CELL) / 2 - 1.5}px;width:${CELL + 3}px;height:${CELL + 3}px;border:1.5px solid #fff;box-shadow:0 0 0 1.5px #000c, inset 0 0 0 1px #000c;pointer-events:none}
    .loupe div{padding:4px 8px;display:flex;justify-content:space-between}
  </style>
  <div class="loupe" hidden><div class="zoom"><canvas width="${GRID}" height="${GRID}"></canvas><span class="cursor"></span></div><div><span class="hex"></span><span>Esc to cancel</span></div></div>`
  const loupe = root.querySelector<HTMLDivElement>(".loupe")!
  const lcanvas = loupe.querySelector("canvas")!
  const lctx = lcanvas.getContext("2d")!
  const label = loupe.querySelector<HTMLSpanElement>(".hex")!

  let x = Math.round(window.innerWidth / 2)
  let y = Math.round(window.innerHeight / 2)
  let current = "#000000"

  const hex = (r: number, g: number, b: number) =>
    "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")

  const render = () => {
    const px = Math.min(img.width - 1, Math.max(0, Math.round(x * scale)))
    const py = Math.min(img.height - 1, Math.max(0, Math.round(y * scale)))
    const half = (GRID - 1) / 2
    const data = sctx.getImageData(px - half, py - half, GRID, GRID)
    lctx.putImageData(data, 0, 0)
    const i = (half * GRID + half) * 4
    current = hex(data.data[i]!, data.data[i + 1]!, data.data[i + 2]!)
    label.textContent = current
    // Centre cell marker is drawn by a border on the canvas overlay.
    const left = x + 20 + size + 8 > window.innerWidth ? x - size - 28 : x + 20
    const top = y + 20 + size + 40 > window.innerHeight ? y - size - 56 : y + 20
    loupe.style.left = `${left}px`
    loupe.style.top = `${top}px`
    loupe.hidden = false
  }

  const teardown = () => {
    window.removeEventListener("keydown", onKey, true)
    window.removeEventListener("resize", teardown)
    host.remove()
    if (w.__latebroToolStop === stopSelf) delete w.__latebroToolStop
    w.__latebroPickerActive = false
  }

  // One Latebro tool overlay per page: a new launch stops this one first.
  const stopSelf = teardown
  w.__latebroToolStop = stopSelf

  const finish = async () => {
    const color = current
    window.removeEventListener("keydown", onKey, true)
    loupe.hidden = true
    host.style.cursor = "default"
    try {
      await navigator.clipboard.writeText(color)
    } catch {
      /* clipboard may be blocked on some pages; the panel still shows it */
    }
    try {
      const got = await browser.storage.local.get(COLOR_HISTORY_KEY)
      const list = (got[COLOR_HISTORY_KEY] ?? []) as PickedColor[]
      const next: PickedColor = { hex: color, at: Date.now(), url: location.href }
      await browser.storage.local.set({
        [COLOR_HISTORY_KEY]: addToHistory(list, next),
      })
    } catch {
      /* ignore */
    }
    // Reopen the tool window on the page with the picked color loaded from
    // history. The popup is closed by now; this is where the person sees
    // what they picked, and can pick again.
    teardown()
    void browser.runtime
      .sendMessage({ type: "latebro:open-panel", panel: "color" })
      .catch(() => {})
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault()
      return teardown()
    }
    const step = e.shiftKey ? 10 : 1
    const move: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (move[e.key]) {
      e.preventDefault()
      x = Math.max(0, Math.min(window.innerWidth - 1, x + move[e.key]![0]))
      y = Math.max(0, Math.min(window.innerHeight - 1, y + move[e.key]![1]))
      render()
    } else if (e.key === "Enter") {
      e.preventDefault()
      void finish()
    }
  }

  host.addEventListener("mousemove", (e) => {
    x = e.clientX
    y = e.clientY
    render()
  })
  host.addEventListener("click", (e) => {
    e.preventDefault()
    e.stopPropagation()
    x = e.clientX
    y = e.clientY
    render()
    void finish()
  })
  host.addEventListener("wheel", (e) => e.preventDefault(), { passive: false })
  host.addEventListener("contextmenu", (e) => {
    e.preventDefault()
    teardown()
  })
  window.addEventListener("keydown", onKey, true)
  // The screenshot is only valid for this viewport size.
  window.addEventListener("resize", teardown)

  document.documentElement.append(host)
  render()
})
