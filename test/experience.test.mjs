import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"
import * as api from "../data/experience-api.ts"
import { portfolioNavigation } from "../data/navigation.ts"

const role = {
  id: "a".repeat(24), company: "Fixture Lab", position: "Research Engineer",
  employmentType: "Full-time", location: "Fixture City", description: "Fixture description",
  startDate: "2024-06", endDate: null, current: true, technologies: ["React"], displayOrder: 0,
}

test("experience client builds filters and versioned CRUD and publication requests", async (t) => {
  const calls = []
  const existing = { ...role, status: "draft", version: 2 }
  const { id, ...fields } = role
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push([path, options])
    if (options.method === "DELETE") return new Response(null, { status: 204 })
    return Response.json({ item: existing, items: [existing], total: 1, page: 2, limit: 1 })
  })
  const path = api.experienceListPath("fixture & lab", "draft", "Full-time", 2)
  assert.equal((await api.readExperienceList(path, AbortSignal.timeout(500))).page, 2)
  assert.equal((await api.readOwnerExperience(api.experienceDetailPath(id), AbortSignal.timeout(500))).id, id)
  await api.saveExperience(fields)
  await api.saveExperience(fields, existing)
  await api.setExperienceStatus(existing, "published")
  await api.deleteExperience(existing)
  assert.equal(calls[0][0], "/api/admin/experience?q=fixture+%26+lab&status=draft&employmentType=Full-time&page=2")
  assert.equal(calls[2][1].method, "POST")
  assert.equal(JSON.parse(calls[2][1].body).endDate, null)
  assert.equal(calls[3][1].headers["If-Match"], '"2"')
  assert.equal(calls[4][0], `/api/admin/experience/${id}/status`)
  assert.deepEqual(JSON.parse(calls[4][1].body), { status: "published" })
  assert.equal(calls[5][1].headers["If-Match"], '"2"')
})

test("experience client exposes field validation and conflict feedback", async (t) => {
  let response = Response.json({ error: "Check fields", fields: { endDate: "Choose a date." } }, { status: 422 })
  t.mock.method(globalThis, "fetch", async () => response)
  await assert.rejects(api.saveExperience(role), (error) => error.fields.endDate === "Choose a date.")
  response = Response.json({}, { status: 409 })
  await assert.rejects(api.saveExperience(role), /Reopen it/)
})

test("public data distinguishes empty and failed loads and only links to a rendered timeline", async (t) => {
  let response = Response.json({ items: [role] })
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.example.test/api/experience")
    assert.equal(options.cache, "no-store")
    return response
  })
  const require = createRequire(import.meta.url)
  const source = ts.transpileModule(readFileSync(new URL("../components/sections/experience-section.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const exports = {}
  new Function("require", "exports", source)((specifier) => {
    if (specifier === "@/data/experience-api") return api
    if (specifier === "@/components/shared/portfolio-ui") return { SectionHeading: ({ id, title }) => createElement("h2", { id }, title) }
    return require(specifier)
  }, exports)
  const render = (records) => renderToStaticMarkup(createElement(exports.ExperienceSection, { records: records ?? [] }))
  const published = await api.readPublicExperience("https://api.example.test")
  assert.match(render(published), /Research Engineer/)
  assert.match(render(published), /Jun 2024 – Present/)
  assert.match(render(published), /React/)
  assert.ok(portfolioNavigation(!!published?.length).some(({ href }) => href === "#experience"))
  for (const [result, expected] of [[Response.json({ items: [] }), []], [Response.json({}, { status: 503 }), null]]) {
    response = result
    const records = await api.readPublicExperience("https://api.example.test")
    assert.deepEqual(records, expected)
    assert.equal(render(records), "")
    assert.ok(!portfolioNavigation(!!records?.length).some(({ href }) => href === "#experience"))
  }
})
