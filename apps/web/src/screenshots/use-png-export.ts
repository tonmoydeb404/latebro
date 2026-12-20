import { useCallback, useState } from "react"

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type ExportOptions = {
  /** Export scale — 2 means a PNG with twice the CSS pixel dimensions. */
  scale: number
  filename: string
}

/**
 * Renders a DOM node to a PNG at its exact layout size (x scale) and
 * triggers a download. Frames use only system fonts, so no font embedding
 * is needed; nodes are measured untransformed so previews can be CSS-scaled
 * down while exports stay pixel-perfect.
 */
export function usePngExport() {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)

  const exportNode = useCallback(
    async (
      id: string,
      node: HTMLElement,
      { scale, filename }: ExportOptions
    ) => {
      setBusyId(id)
      // The preview wraps the frame in a CSS scale transform. html-to-image
      // copies that transform into the clone, which would shrink the content
      // inside the full-size canvas — so neutralize it for the export.
      const prevTransform = node.style.transform
      const prevVisibility = node.style.visibility
      node.style.transform = "none"
      node.style.visibility = "visible"
      try {
        // Static import would pull html-to-image into the SSR bundle.
        const { toPng } = await import("html-to-image")
        await document.fonts.ready
        const dataUrl = await toPng(node, { pixelRatio: scale })
        const link = document.createElement("a")
        link.download = filename
        link.href = dataUrl
        link.click()
      } finally {
        node.style.transform = prevTransform
        node.style.visibility = prevVisibility
        setBusyId(null)
      }
    },
    []
  )

  const exportAll = useCallback(
    async (
      assets: { id: string; filename: string; scale: number }[],
      getNode: (id: string) => HTMLElement | undefined
    ) => {
      for (let i = 0; i < assets.length; i++) {
        const asset = assets[i]!
        const node = getNode(asset.id)
        if (!node) continue
        setProgress(`${i + 1} / ${assets.length}`)
        await exportNode(asset.id, node, {
          scale: asset.scale,
          filename: asset.filename,
        })
        // Let the browser settle the previous download before the next one.
        await delay(400)
      }
      setProgress(null)
    },
    [exportNode]
  )

  return { busyId, progress, exportNode, exportAll }
}
