"use client"

import Lenis from "lenis"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { HiOutlineChevronDown } from "react-icons/hi2"
import { portfolioNavigation } from "@/data/navigation"
import {
  homepageScrollBehavior,
  homepageScrollTargets,
} from "@/lib/homepage-scroll"

const ActiveSection = createContext("#home")
const modalSelector =
  '[role="dialog"][data-open], [role="alertdialog"][data-open]'
const sectionLabels = new Map(
  portfolioNavigation(true, true).map(({ label, href }) => [
    href.slice(1),
    label,
  ])
)

export function useHomepageActiveSection() {
  return useContext(ActiveSection)
}

export function HomepageScroll({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const control = useRef<HTMLAnchorElement>(null)
  const [active, setActive] = useState("home")
  const [next, setNext] = useState<string>()
  useEffect(() => {
    const page = root.current
    const main = page?.querySelector("main")
    if (!page || !main) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let lenis: Lenis | undefined
    let frame = 0
    let sections: HTMLElement[] = []
    let modalOpen = false

    function measure() {
      frame = 0
      const activationLine = Math.min(window.innerHeight * 0.33, 230)
      const atBottom =
        document.documentElement.scrollHeight -
          window.scrollY -
          window.innerHeight <=
        2
      const positions = sections.map((section) => {
        const { top, width, height } = section.getBoundingClientRect()
        return {
          id: section.id,
          top,
          visible:
            !section.hidden &&
            width > 0 &&
            height > 0 &&
            getComputedStyle(section).visibility === "visible",
        }
      })
      const targets = homepageScrollTargets(positions, activationLine, atBottom)
      setActive(targets.active)
      setNext(modalOpen ? undefined : targets.next)
      const floating = control.current
      if (!floating || document.activeElement === floating) return
      const bounds = floating.getBoundingClientRect()
      const viewport = document.documentElement.clientWidth
      const edge = Math.min(bounds.left, viewport - bounds.right)
      const occupied = (left: number) =>
        [left + 2, left + bounds.width / 2, left + bounds.width - 2].some((x) =>
          [
            bounds.top + 2,
            bounds.bottom - 2,
            bounds.top + bounds.height / 2,
          ].some((y) =>
            document.elementsFromPoint(x, y).some((element) => {
              const action = element.closest(
                "button, a[href], input, select, textarea, [role='button']"
              )
              return action && action !== floating && main?.contains(action)
            })
          )
        )
      floating.dataset.dock = !occupied(viewport - edge - bounds.width)
        ? "right"
        : !occupied(edge)
          ? "left"
          : "hidden"
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }

    function syncMotion() {
      if (motion.matches) {
        lenis?.destroy()
        lenis = undefined
        return
      }
      if (lenis) return
      try {
        lenis = new Lenis({
          autoRaf: true,
          anchors: false,
          syncTouch: false,
          prevent: (node) =>
            !!node.closest(
              '[role="dialog"], [role="alertdialog"], .navigation-panel'
            ),
          virtualScroll: () => !modalOpen,
        })
      } catch {
        // Native anchors and scrolling remain usable if Lenis cannot initialize.
      }
    }

    function click(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        modalOpen
      )
        return
      const anchor =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>(
              ".portfolio-header a, .portfolio-footer a, a[data-homepage-next]"
            )
          : null
      const href = anchor?.getAttribute("href")
      if (
        !href?.startsWith("#") ||
        anchor?.target ||
        anchor?.hasAttribute("download")
      )
        return
      const target = sections.find((section) => section.id === href.slice(1))
      if (
        !target?.getClientRects().length ||
        target.hidden ||
        getComputedStyle(target).visibility !== "visible"
      ) {
        if (sectionLabels.has(href.slice(1))) event.preventDefault()
        return
      }
      event.preventDefault()
      if (window.location.hash !== href)
        window.history.pushState(null, "", href)
      const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
      const top = Math.max(
        0,
        window.scrollY + target.getBoundingClientRect().top - offset
      )
      if (event.detail === 0) {
        target.tabIndex = -1
        target.focus({ preventScroll: true })
      }
      const behavior = homepageScrollBehavior(motion.matches, !!lenis)
      if (behavior === "lenis") lenis?.scrollTo(top)
      else window.scrollTo({ top, behavior })
      schedule()
    }

    function onHistory() {
      lenis?.reset()
      schedule()
    }

    const sizes = new ResizeObserver(schedule)
    function syncSections() {
      const current = Array.from(
        main!.querySelectorAll<HTMLElement>(":scope > section[id]")
      )
      if (
        sections.length !== current.length ||
        sections.some((section, i) => section !== current[i])
      ) {
        sizes.disconnect()
        sizes.observe(main!)
        current.forEach((section) => sizes.observe(section))
        sections = current
      }
      const nextModal = !!document.querySelector(modalSelector)
      if (nextModal && !modalOpen) {
        lenis?.reset()
        // Interrupt a pending native smooth scroll when Lenis is unavailable.
        if (!lenis && !motion.matches)
          window.scrollTo({ top: window.scrollY, behavior: "instant" })
      }
      modalOpen = nextModal
      schedule()
    }

    const changes = new MutationObserver(syncSections)
    changes.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-open", "hidden", "aria-hidden"],
    })
    syncMotion()
    syncSections()
    motion.addEventListener("change", syncMotion)
    page.addEventListener("click", click)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    window.addEventListener("popstate", onHistory)
    window.addEventListener("hashchange", onHistory)
    return () => {
      motion.removeEventListener("change", syncMotion)
      page.removeEventListener("click", click)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("popstate", onHistory)
      window.removeEventListener("hashchange", onHistory)
      changes.disconnect()
      sizes.disconnect()
      window.cancelAnimationFrame(frame)
      lenis?.destroy()
    }
  }, [])

  return (
    <ActiveSection.Provider value={`#${active}`}>
      <div className="portfolio" ref={root}>
        {children}
        {next && (
          <a
            ref={control}
            href={`#${next}`}
            className="floating-scroll"
            data-homepage-next
            aria-label={`Scroll to ${sectionLabels.get(next) ?? "the next section"}`}
          >
            <span className="scroll-mouse" aria-hidden="true" />
            <span className="floating-scroll-label">Scroll to explore</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </a>
        )}
      </div>
    </ActiveSection.Provider>
  )
}
