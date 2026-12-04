import assert from "node:assert/strict"
import { test } from "node:test"
import { homepageStatistics } from "../data/homepage-statistics.ts"
import { homepageScrollBehavior, homepageScrollTargets } from "../lib/homepage-scroll.ts"
import { portfolioNavigation } from "../data/navigation.ts"

test("hero metrics use aggregate counts and the complete public education dataset", () => {
  const projects = { items: [{}], featuredTotal: 31, total: 44 }
  const scientific = { items: [{}], uniqueResearchAreaCount: 9, total: 16 }
  const education = [{ id: "first" }, { id: "second" }, { id: "third" }]
  assert.deepEqual(homepageStatistics({ projects, scientific, education }).map(({ count }) => count), [31, 9, 3])
})

test("successful zero, failed requests and a streaming project count stay distinct", () => {
  const zeros = homepageStatistics({ projects: { featuredTotal: 0 }, scientific: { uniqueResearchAreaCount: 0 }, education: [] })
  assert.deepEqual(zeros.map(({ count }) => count), [0, 0, 0])
  const failures = homepageStatistics({ projects: null, scientific: null, education: null })
  assert.deepEqual(failures.map(({ count }) => count), [null, null, null])
  assert.deepEqual(homepageStatistics({ scientific: { uniqueResearchAreaCount: 2 }, education: [] }).map(({ count }) => count), [undefined, 2, 0])
  assert.equal(homepageStatistics({ projects: { featuredTotal: -1 }, scientific: null, education: [] })[0].count, null)
})

test("scroll targets follow live visible sections and disappear at the end", () => {
  const sections = [
    { id: "home", top: -300, visible: true },
    { id: "education", top: 90, visible: true },
    { id: "experience", top: 260, visible: false },
    { id: "skills", top: 420, visible: true },
    { id: "scientific-articles", top: 530, visible: true },
    { id: "contact", top: 900, visible: true },
  ]
  assert.deepEqual(homepageScrollTargets(sections, 230, false), { active: "education", next: "skills" })
  assert.deepEqual(homepageScrollTargets(sections, 450, false), { active: "skills", next: "scientific-articles" })
  assert.deepEqual(homepageScrollTargets(sections, 230, true), { active: "contact", next: undefined })
  assert.deepEqual(homepageScrollTargets(sections, 950, false), { active: "contact", next: undefined })
  assert.equal(homepageScrollTargets([], 230, false).next, undefined)
})

test("conditional homepage links and motion fallbacks follow their inputs", () => {
  assert.deepEqual(portfolioNavigation(true, true).map(({ href }) => href).slice(2, 7),
    ["#education", "#experience", "#skills", "#scientific-articles", "#projects"])
  assert.ok(!portfolioNavigation(false, false).some(({ href }) => ["#experience", "#scientific-articles"].includes(href)))
  assert.equal(homepageScrollBehavior(true, true), "instant")
  assert.equal(homepageScrollBehavior(true, false), "instant")
  assert.equal(homepageScrollBehavior(false, true), "lenis")
  assert.equal(homepageScrollBehavior(false, false), "smooth")
})

test("homepage mounting manages one Lenis instance, modal wheel passthrough and route cleanup", async () => {
  const { readFileSync } = await import("node:fs")
  const { createRequire } = await import("node:module")
  const { default: ts } = await import("typescript")
  const helpers = await import("../lib/homepage-scroll.ts")
  const { portfolioNavigation } = await import("../data/navigation.ts")
  const require = createRequire(import.meta.url)
  const effects = []
  const refs = [{ current: null }, { current: null }]
  const listeners = new Map()
  const removed = []
  const events = (scope) => ({
    addEventListener(type, listener) {
      const key = scope + ":" + type
      assert.ok(!listeners.has(key), `duplicate ${key}`)
      listeners.set(key, listener)
    },
    removeEventListener(type, listener) {
      const key = scope + ":" + type
      assert.equal(listeners.get(key), listener)
      listeners.delete(key)
      removed.push(key)
    },
  })
  const main = { querySelectorAll: () => [] }
  const page = { ...events("page"), querySelector: () => main }
  refs[0].current = page
  const window = { ...events("window"), requestAnimationFrame: () => 1, cancelAnimationFrame: () => {} }
  const media = { ...events("media"), matches: false }
  window.matchMedia = () => media
  let dialog = false
  const document = { body: {}, querySelector: () => dialog ? {} : null }
  const disconnected = []
  let observer
  class Mutation {
    constructor(callback) { observer = callback }
    observe() {}
    disconnect() { disconnected.push("mutation") }
  }
  class Resize {
    observe() {}
    disconnect() { disconnected.push("resize") }
  }
  const engines = []
  class Lenis {
    constructor(options) {
      this.options = options
      this.resets = 0
      engines.push(this)
    }
    reset() { this.resets++ }
    destroy() { this.destroyed = true }
  }
  const source = ts.transpileModule(readFileSync(new URL("../components/layout/homepage-scroll.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText
  const exports = {}
  new Function("require", "exports", "window", "document", "MutationObserver", "ResizeObserver", source)((specifier) => {
    if (specifier === "react") return {
      createContext: () => ({}), useRef: () => refs.shift(), useState: () => [null, () => {}], useEffect: (effect) => effects.push(effect),
    }
    if (specifier === "lenis") return Lenis
    if (specifier === "@/data/navigation") return { portfolioNavigation }
    if (specifier === "@/lib/homepage-scroll") return helpers
    return require(specifier)
  }, exports, window, document, Mutation, Resize)
  exports.HomepageScroll({})
  const dispose = effects[0]()
  assert.equal(engines.length, 1)
  assert.equal(engines[0].options.autoRaf, true)
  assert.equal(engines[0].options.syncTouch, false)
  assert.ok(engines[0].options.virtualScroll())
  dialog = true
  observer()
  assert.equal(engines[0].resets, 1)
  assert.equal(engines[0].options.virtualScroll(), false)
  dialog = false
  observer()
  assert.equal(engines.length, 1)
  media.matches = true
  listeners.get("media:change")()
  assert.ok(engines[0].destroyed)
  media.matches = false
  listeners.get("media:change")()
  assert.equal(engines.length, 2)
  dispose()
  assert.ok(engines[1].destroyed)
  assert.equal(listeners.size, 0)
  assert.ok(removed.includes("window:scroll"))
  assert.deepEqual(disconnected, ["mutation", "resize"])
})
