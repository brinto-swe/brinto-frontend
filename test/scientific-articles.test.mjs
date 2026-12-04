import assert from "node:assert/strict"
import { test } from "node:test"
import * as api from "../data/scientific-articles-api.ts"
import { portfolioNavigation } from "../data/navigation.ts"

const base = { title: "Research", slug: "research", abstract: "Short", description: "Full",
  publicationName: "Journal", authors: ["First", "Second"], publicationDate: "2024-02-29", doi: "",
  researchArea: "AI", keywords: ["Research"], paperUrl: "https://example.test/paper", pdfUrl: "", displayOrder: 0 }
const existing = { id: "a".repeat(24), version: 3 }

test("owner requests preserve order and cover intent, and use versioned edits", async (t) => {
  const calls = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push([path, options])
    return options.method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({ item: existing, items: [existing] })
  })
  const signal = AbortSignal.timeout(500)
  await api.readOwnerArticleList(api.ownerArticleListPath("research author", "draft", "ai", 2), signal)
  await api.readOwnerArticle(api.ownerArticlePath(existing.id), signal)
  await api.saveScientificArticle({ ...base, cover: { assetId: "b".repeat(24), altText: "Graph" } })
  const { slug, ...fields } = base
  await api.saveScientificArticle({ ...fields, cover: null }, existing)
  await api.changeArticleStatus(existing, "published")
  await api.deleteScientificArticle(existing)
  assert.equal(calls[0][0], "/api/admin/scientific-articles?q=research+author&status=draft&researchArea=ai&page=2")
  const draft = JSON.parse(calls[2][1].body)
  assert.equal(draft.slug, slug)
  assert.deepEqual(draft.authors, base.authors)
  assert.equal(draft.cover.altText, "Graph")
  assert.ok(!("slug" in JSON.parse(calls[3][1].body)))
  assert.equal(JSON.parse(calls[3][1].body).cover, null)
  assert.equal(calls[3][1].headers["If-Match"], '"3"')
  assert.deepEqual(JSON.parse(calls[4][1].body), { status: "published" })
  assert.equal(calls[5][1].headers["If-Match"], '"3"')
  assert.equal(api.scientificSlug("  Étude / AI  "), "etude-ai")
})

test("public initial loading distinguishes listing, empty, and outage for navigation", async (t) => {
  let response = Response.json({ items: [{ slug: "research" }], total: 1, uniqueResearchAreaCount: 4 })
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, "https://example.test/api/scientific-articles?page=1&researchArea=")
    assert.equal(options.cache, "no-store")
    return response
  })
  const populated = await api.readInitialScientificArticles("https://example.test")
  assert.equal(populated.uniqueResearchAreaCount, 4)
  const links = portfolioNavigation(true, !!populated.items.length).map(({ href }) => href)
  assert.deepEqual(links.slice(2,7), ["#education", "#experience", "#skills", "#scientific-articles", "#projects"])
  response = Response.json({ items: [], total: 0 })
  assert.deepEqual((await api.readInitialScientificArticles("https://example.test")).items, [])
  response = Response.json({}, { status: 503 })
  assert.equal(await api.readInitialScientificArticles("https://example.test"), null)
  assert.ok(!portfolioNavigation(true, false).some(({ href }) => href === "#scientific-articles"))
})

test("article detail and validation errors retain their intended API contracts", async (t) => {
  let response = Response.json({ item: base })
  t.mock.method(globalThis, "fetch", async () => response)
  assert.equal((await api.readPublicArticle(api.publicArticlePath("research"), AbortSignal.timeout(500))).description, "Full")
  response = Response.json({ fields: { doi: "Invalid DOI" }, error: "Check fields" }, { status: 422 })
  await assert.rejects(api.saveScientificArticle(base), (error) => error.fields.doi === "Invalid DOI")
  response = Response.json({ code: "SCIENTIFIC_ARTICLE_INDEX_REQUIRED", error: "Index required" }, { status: 503 })
  await assert.rejects(api.saveScientificArticle(base), /Index required/)
})
