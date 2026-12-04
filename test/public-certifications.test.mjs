import assert from "node:assert/strict"
import { test } from "node:test"
import {
  CertificationApiError,
  discoverPublishedCertificateCategories,
  publicCertificationListPath,
  publicCertificationPath,
  readPublicCertification,
  readPublicCertificationList,
} from "../data/certifications-api.ts"

const fixture = {
  id: "a".repeat(24),
  title: "Fixture certificate",
  issuer: "Fixture issuer",
  category: "cloud",
  issueDate: "2025-03-01",
  expirationDate: null,
  featured: true,
  image: null,
}

test("public gallery requests published pages, preserves backend order and loads details separately", async (t) => {
  const second = {
    ...fixture,
    id: "b".repeat(24),
    title: "Another certificate",
  }
  const page = { items: [second, fixture], page: 2, limit: 6, total: 8 }
  const calls = []
  t.mock.method(globalThis, "fetch", (path, options) => {
    calls.push(path)
    assert.equal(options.cache, "no-store")
    assert.ok(options.signal instanceof AbortSignal)
    if (path === publicCertificationPath(fixture.id)) {
      return Response.json({
        item: {
          ...fixture,
          description: "Full description",
          credentialId: "OPTED-IN",
        },
      })
    }
    return Response.json(page)
  })
  const records = await readPublicCertificationList(
    publicCertificationListPath("cloud", 2)
  )
  assert.deepEqual(records, page)
  assert.ok(!("credentialId" in records.items[1]))
  const detail = await readPublicCertification(
    publicCertificationPath(fixture.id)
  )
  assert.equal(detail.credentialId, "OPTED-IN")
  assert.equal(detail.description, "Full description")
  assert.deepEqual(calls, [
    "/api/certifications?page=2&limit=6&category=cloud",
    "/api/certifications/" + fixture.id,
  ])
})

test("category discovery probes only unseen categories when published results span pages", async (t) => {
  const paths = []
  t.mock.method(globalThis, "fetch", (path) => {
    const query = new URL(path, "http://localhost").searchParams
    paths.push(query.get("category"))
    assert.equal(query.get("limit"), "1")
    return Response.json({
      page: 1,
      limit: 1,
      total: query.get("category") === "tools" ? 1 : 0,
      items:
        query.get("category") === "tools"
          ? [{ ...fixture, category: "tools" }]
          : [],
    })
  })
  const one = { items: [fixture], page: 1, limit: 1, total: 1 }
  assert.deepEqual(await discoverPublishedCertificateCategories(one), ["cloud"])
  assert.deepEqual(paths, [])
  assert.deepEqual(
    await discoverPublishedCertificateCategories({ ...one, total: 2 }),
    ["cloud", "tools"]
  )
  assert.equal(paths.length, 7)
  assert.ok(!paths.includes("cloud"))
})

test("empty, unavailable and unpublished public responses never use demo records", async (t) => {
  const path = publicCertificationListPath()
  let response = Response.json({ items: [], page: 1, limit: 6, total: 0 })
  t.mock.method(globalThis, "fetch", async () => response)
  assert.deepEqual((await readPublicCertificationList(path)).items, [])
  response = Response.json({ error: "Unavailable" }, { status: 503 })
  await assert.rejects(
    readPublicCertificationList(path),
    /temporarily unavailable/
  )
  response = Response.json({ items: [] })
  await assert.rejects(readPublicCertificationList(path), /Invalid public/)
  response = Response.json({ error: "Certificate not found" }, { status: 404 })
  await assert.rejects(
    readPublicCertification(publicCertificationPath(fixture.id)),
    (error) => error instanceof CertificationApiError && error.status === 404
  )
})
