import { collectPageColors } from "@workspace/tools/lib/page-colors"

/** Injected by the bridge; result is read back from `__latebroPageColors`. */
export default defineUnlistedScript(() => {
  ;(window as unknown as { __latebroPageColors: unknown }).__latebroPageColors =
    collectPageColors()
})
