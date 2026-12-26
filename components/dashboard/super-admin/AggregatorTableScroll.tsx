"use client"

import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as ScrollArea from '@radix-ui/react-scroll-area'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function AggregatorTableScroll({ children, label = 'Aggregator list' }: { children: ReactNode; label?: string }) {
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  useEffect(() => {
    const box = viewport.current
    const table = content.current
    if (!box || !table) return

    const measure = () => {
      const left = box.scrollLeft > 1
      const right = box.scrollWidth - box.clientWidth - box.scrollLeft > 1
      setEdges(prev => prev.left === left && prev.right === right ? prev : { left, right })
    }

    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(table)
    box.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      box.removeEventListener('scroll', measure)
    }
  }, [])

  function scrollColumns(direction: -1 | 1) {
    const box = viewport.current
    if (!box) return
    box.scrollBy({
      left: direction * Math.round(box.clientWidth * 0.75),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  const overflow = edges.left || edges.right
  const action = 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-blue-fixed-light/40 bg-blue-fixed-light/10 text-blue-fixed-hover dark:text-[#93c5fd] enabled:hover:bg-blue-fixed-light/20 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-fixed-light'

  return (
    <div>
      {overflow && (
        <div className="mb-2 flex items-center justify-end gap-2">
          <span className="mr-1 text-xs font-medium text-muted-foreground">Scroll columns</span>
          <button type="button" aria-label="Scroll columns left" disabled={!edges.left} onClick={() => scrollColumns(-1)} className={action}>
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Scroll columns right" disabled={!edges.right} onClick={() => scrollColumns(1)} className={action}>
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}
      <ScrollArea.Root type="auto" className="relative isolate rounded-lg border border-border">
        <ScrollArea.Viewport
          ref={viewport}
          role="region"
          aria-label={label}
          tabIndex={overflow ? 0 : -1}
          className="w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-fixed-light"
        >
          <div ref={content} className={overflow ? 'min-w-[1360px] pb-3' : 'min-w-[1360px]'}>{children}</div>
        </ScrollArea.Viewport>
        {edges.left && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-card via-card/60 to-transparent" />}
        {edges.right && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-card via-card/60 to-transparent" />}
        <ScrollArea.Scrollbar orientation="horizontal" className="z-10 flex h-3 touch-none select-none flex-col rounded-full bg-muted p-0.5">
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-blue-fixed-light hover:bg-blue-fixed" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </div>
  )
}
