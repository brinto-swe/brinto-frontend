import assert from "node:assert/strict"
import { test } from "node:test"
import {
  CertificationApiError,
  certificationChanges,
  certificationListPath,
  certificationPath,
  changeCertificationStatus,
  createCertification,
  deleteCertification,
  readCertification,
  readCertificationList,
  updateCertification,
} from "../data/certifications-api.ts"

const input = {
  title: "Fixture certificate",
  issuer: "Fixture issuer",
  category: "cloud",
  description: "",
  issueDate: null,
  expirationDate: null,
  credentialId: "ABC-123",
  showCredentialId: false,
  verificationUrl: "",
  featured: false,
  image: { assetId: "a".repeat(24), altText: "Certificate preview" },
}
const id = "b".repeat(24)
const etag = '"2025-03-01T17:21:00.000Z"'

test("certificate listing preserves pagination, status counts and encoded owner search", async (t) => {
  const controller = new AbortController()
  const page = {
    items: [],
    page: 2,
    limit: 5,
    total: 6,
    countsByStatus: { draft: 3, published: 2, archived: 1 },
  }
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(
      path,
      "/api/admin/certifications?page=2&limit=5&q=ABC%2B123&category=cloud&status=draft"
    )
    assert.equal(options.cache, "no-store")
    assert.equal(options.credentials, "same-origin")
    assert.ok(options.signal instanceof AbortSignal)
    return Response.json(page)
  })
  assert.deepEqual(
    await readCertificationList(
      certificationListPath(" ABC+123 ", "cloud", "draft", 2),
      controller.signal
    ),
    page
  )
})

test("logical create retries send the same idempotency key and uploaded asset reference", async (t) => {
  const key = "certificate-create-fixture-key"
  let calls = 0
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, "/api/admin/certifications")
    assert.equal(options.method, "POST")
    assert.equal(options.headers.get("Idempotency-Key"), key)
    assert.deepEqual(JSON.parse(options.body), input)
    if (++calls === 1)
      return Response.json({ error: "Saving failed." }, { status: 503 })
    return Response.json({ item: { id, status: "draft" } }, { status: 201 })
  })
  await assert.rejects(
    createCertification(input, key),
    /temporarily unavailable/
  )
  await createCertification(input, key)
  assert.equal(calls, 2)
})

test("detail extracts the ETag and mutable actions use If-Match", async (t) => {
  const calls = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push([
      path,
      options.method ?? "GET",
      options.headers.get("If-Match"),
      options.body && JSON.parse(options.body),
    ])
    return options.method === "DELETE"
      ? new Response(null, { status: 204 })
      : Response.json({ item: { id } }, { headers: { ETag: etag } })
  })
  const version = await readCertification(certificationPath(id))
  assert.equal(version.etag, etag)
  await updateCertification(
    id,
    certificationChanges(input, { ...input, title: "Edited" }),
    version.etag
  )
  await updateCertification(
    id,
    certificationChanges(input, { ...input, image: null }),
    version.etag
  )
  await updateCertification(
    id,
    certificationChanges(input, {
      ...input,
      image: { assetId: "c".repeat(24), altText: "New" },
    }),
    version.etag
  )
  for (const status of ["published", "archived", "draft"])
    await changeCertificationStatus(id, status, version.etag)
  await deleteCertification(id, version.etag)
  assert.deepEqual(calls, [
    [certificationPath(id), "GET", null, undefined],
    [certificationPath(id), "PATCH", etag, { title: "Edited" }],
    [certificationPath(id), "PATCH", etag, { image: null }],
    [
      certificationPath(id),
      "PATCH",
      etag,
      { image: { assetId: "c".repeat(24), altText: "New" } },
    ],
    ...["published", "archived", "draft"].map((status) => [
      certificationPath(id) + "/status",
      "PATCH",
      etag,
      { status },
    ]),
    [certificationPath(id), "DELETE", etag, undefined],
  ])
})

test("current and alternate stale statuses, field errors, missing versions and outages are surfaced", async (t) => {
  let response
  t.mock.method(globalThis, "fetch", async () => response)
  for (const [status, code] of [
    [409, "CERTIFICATION_CHANGED"],
    [412, "PRECONDITION_FAILED"],
  ]) {
    response = Response.json({ code }, { status })
    await assert.rejects(
      updateCertification(id, { title: "Stale edit" }, etag),
      (error) => error instanceof CertificationApiError && error.stale
    )
  }
  response = Response.json(
    {
      code: "INVALID_CERTIFICATION",
      error: "Invalid certificate",
      fields: { issueDate: "Invalid date." },
    },
    { status: 422 }
  )
  await assert.rejects(
    updateCertification(id, { issueDate: "2026-02-29" }, etag),
    (error) => error.fields?.issueDate === "Invalid date."
  )
  response = Response.json({ item: { id } })
  await assert.rejects(readCertification(certificationPath(id)), /version/)
  response = Response.json({ error: "Unavailable" }, { status: 503 })
  await assert.rejects(
    readCertificationList(certificationListPath()),
    /temporarily unavailable/
  )
})
