import { useLayoutEffect, type RefObject } from 'react'
import { popoverPlacement } from '../services/popoverPlacement'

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
      const bounds = {
        top: viewport?.offsetTop ?? 0,
        left: viewport?.offsetLeft ?? 0,
        height: viewport?.height ?? window.innerHeight,
        width: viewport?.width ?? window.innerWidth,
      }

      // Measure at the new width before limiting the height to either side.
      popup.style.width = `${Math.max(0, Math.min(rect.width, bounds.width - 16))}px`
      popup.style.maxHeight = `${Math.max(0, bounds.height - 16)}px`
      const placement = popoverPlacement(rect, bounds, popup.offsetHeight)

      popup.style.left = `${placement.left}px`
      popup.style.maxHeight = `${placement.maxHeight}px`
      popup.style.top = `${placement.top}px`
    }
    let frame = 0
    const schedulePosition = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(position)
    }
    const onScroll = (event: Event) => {
      if (!(event.target instanceof Node) || !popup.contains(event.target)) schedulePosition()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        onDismiss()
      }
    }
    const observer = new ResizeObserver(schedulePosition)

    observer.observe(control)
    observer.observe(popup)
    position()
    window.addEventListener('resize', schedulePosition)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('pointerdown', onPointerDown)
    window.visualViewport?.addEventListener('resize', schedulePosition)
    window.visualViewport?.addEventListener('scroll', schedulePosition)
    const dialog = control.closest('dialog')

    dialog?.addEventListener('transitionend', schedulePosition)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedulePosition)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('pointerdown', onPointerDown)
      window.visualViewport?.removeEventListener('resize', schedulePosition)
      window.visualViewport?.removeEventListener('scroll', schedulePosition)
      dialog?.removeEventListener('transitionend', schedulePosition)
      if (popup.isConnected && popup.matches(':popover-open')) popup.hidePopover()
    }
  }, [expanded, anchor, panel, root, onDismiss])

}
