import { useEffect, type RefObject } from 'react'

// Scroll only the options, preserving the position of the page or dialog.
export function useActiveOptionScroll(open: boolean, index: number, list: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const container = list.current
    const option = container?.children[index]

    if (!open || !container || !option) return
    const bounds = container.getBoundingClientRect()
    const item = option.getBoundingClientRect()

    if (item.top < bounds.top) container.scrollTop += item.top - bounds.top
    else if (item.bottom > bounds.bottom) container.scrollTop += item.bottom - bounds.bottom
  }, [index, open, list])
}
