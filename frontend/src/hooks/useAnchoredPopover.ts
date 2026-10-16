import { useLayoutEffect, type RefObject } from 'react'

export function useAnchoredPopover(
  expanded: boolean,
  anchor: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLDivElement | null>,
  root: RefObject<HTMLDivElement | null>,
  onDismiss: () => void,
) {
  useLayoutEffect(() => {
    const popup = panel.current
    const control = anchor.current

    if (!expanded || !popup || !control) return

    // The top layer keeps suggestions out of the dialog's scrollable layout.
    popup.showPopover()

    const position = () => {
      const rect = control.getBoundingClientRect()
      const viewport = window.visualViewport
      const viewportTop = viewport?.offsetTop ?? 0
      const viewportLeft = viewport?.offsetLeft ?? 0
      const viewportHeight = viewport?.height ?? window.innerHeight
      const viewportWidth = viewport?.width ?? window.innerWidth
      const below = viewportTop + viewportHeight - rect.bottom - 16
      const above = rect.top - viewportTop - 16
      const openAbove = below < 240 && above > below

      popup.style.width = `${Math.min(rect.width, viewportWidth - 16)}px`
      popup.style.left = `${Math.max(viewportLeft + 8, Math.min(rect.left, viewportLeft + viewportWidth - popup.offsetWidth - 8))}px`
      popup.style.maxHeight = `${Math.max(0, openAbove ? above : below)}px`
      popup.style.top = `${openAbove ? rect.top - popup.offsetHeight - 8 : rect.bottom + 8}px`
    }
    const onScroll = (event: Event) => {
      if (!(event.target instanceof Node) || !popup.contains(event.target)) position()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        onDismiss()
      }
    }
    const observer = new ResizeObserver(position)

    observer.observe(control)
    observer.observe(popup)
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('pointerdown', onPointerDown)
    window.visualViewport?.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    const dialog = control.closest('dialog')

    dialog?.addEventListener('transitionend', position)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('pointerdown', onPointerDown)
      window.visualViewport?.removeEventListener('resize', position)
      window.visualViewport?.removeEventListener('scroll', position)
      dialog?.removeEventListener('transitionend', position)
      if (popup.isConnected && popup.matches(':popover-open')) popup.hidePopover()
    }
  }, [expanded, anchor, panel, root, onDismiss])

}
