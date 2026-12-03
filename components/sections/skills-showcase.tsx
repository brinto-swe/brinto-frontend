"use client"

import { useEffect, useRef, useState } from "react"
import { TechnologyIcon } from "@/components/shared/technology-icon"
import { skillGroups } from "@/data/portfolio"

const rotationInterval = 6000
const manualDelay = 10000

export function SkillsShowcase() {
  const [selection, setSelection] = useState({
    index: 0,
    delay: rotationInterval,
  })
  const [displayed, setDisplayed] = useState(0)
  const [focused, setFocused] = useState(false)
  const [inView, setInView] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const navigation = useRef<HTMLDivElement>(null)
  const technologies = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncMotion = () => setReducedMotion(motion.matches)
    const syncVisibility = () => setPageVisible(!document.hidden)
    syncMotion()
    syncVisibility()
    motion.addEventListener("change", syncMotion)
    document.addEventListener("visibilitychange", syncVisibility)
    const section = navigation.current?.closest("section")
    const observer =
      section && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
        : null
    if (section) observer?.observe(section)
    return () => {
      observer?.disconnect()
      document.removeEventListener("visibilitychange", syncVisibility)
      motion.removeEventListener("change", syncMotion)
    }
  }, [])

  useEffect(() => {
    if (!inView || !pageVisible || reducedMotion || focused) return
    const timer = window.setTimeout(() => {
      setSelection((current) => ({
        index: (current.index + 1) % skillGroups.length,
        delay: rotationInterval,
      }))
    }, selection.delay)
    return () => window.clearTimeout(timer)
  }, [selection, inView, pageVisible, reducedMotion, focused])

  useEffect(() => {
    const strip = navigation.current
    const active = strip?.querySelector("[aria-pressed='true']")
    if (!strip || !active) return
    const bounds = strip.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    const delta =
      item.left < bounds.left
        ? item.left - bounds.left
        : Math.max(0, item.right - bounds.right)
    if (delta)
      strip.scrollBy({
        left: delta,
        behavior: reducedMotion ? "instant" : "smooth",
      })
  }, [selection.index, reducedMotion])

  useEffect(() => {
    if (displayed === selection.index) return
    const list = technologies.current
    const exit = reducedMotion
      ? undefined
      : list?.animate(
          [{ opacity: 1 }, { opacity: 0, transform: "translateY(-2px)" }],
          { duration: 160, easing: "ease-in", fill: "forwards" }
        )
    let current = true
    void (exit?.finished ?? Promise.resolve()).then(
      () => {
        if (current) setDisplayed(selection.index)
      },
      () => {} // A newer choice cancels the outgoing animation.
    )
    return () => {
      current = false
      exit?.cancel()
    }
  }, [displayed, selection.index, reducedMotion])

  const { title, skills } =
    skillGroups[reducedMotion ? selection.index : displayed]

  return (
    <div className="skills-showcase">
      <div
        ref={navigation}
        className="skills-category-nav"
        role="group"
        aria-label="Skill categories"
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) setFocused(true)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(false)
        }}
      >
        {skillGroups.map((group, index) => (
          <button
            key={group.title}
            type="button"
            aria-pressed={selection.index === index}
            aria-controls="skill-technologies"
            onClick={() => setSelection({ index, delay: manualDelay })}
          >
            {group.title}
          </button>
        ))}
      </div>
      <div id="skill-technologies" role="group" aria-label={title}>
        <ul ref={technologies} className="skills-technologies" key={title}>
          {skills.map((skill) => (
            <li key={skill}>
              <TechnologyIcon name={skill} />
              <span>{skill}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
