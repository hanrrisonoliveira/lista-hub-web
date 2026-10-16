interface AnchorBounds {
  left: number
  top: number
  bottom: number
  width: number
}

interface ViewportBounds {
  left: number
  top: number
  width: number
  height: number
}

export function popoverPlacement(anchor: AnchorBounds, viewport: ViewportBounds, contentHeight: number) {
  const gap = 8
  const minTop = viewport.top + gap
  const minLeft = viewport.left + gap
  const visibleHeight = Math.max(0, viewport.height - gap * 2)
  const width = Math.max(0, Math.min(anchor.width, viewport.width - gap * 2))
  const maxBottom = minTop + visibleHeight
  const below = Math.max(0, Math.min(visibleHeight, maxBottom - anchor.bottom - gap))
  const above = Math.max(0, Math.min(visibleHeight, anchor.top - gap - minTop))
  // Prefer a predictable position below when at least two options can be seen.
  const minimumHeight = Math.min(contentHeight, 132)
  const openAbove = below < minimumHeight && above > below
  const maxHeight = openAbove ? above : below
  const height = Math.min(contentHeight, maxHeight)
  const preferredTop = openAbove ? anchor.top - height - gap : anchor.bottom + gap

  return {
    width,
    left: Math.max(minLeft, Math.min(anchor.left, viewport.left + viewport.width - width - gap)),
    top: Math.max(minTop, Math.min(preferredTop, maxBottom - height)),
    maxHeight,
  }
}
