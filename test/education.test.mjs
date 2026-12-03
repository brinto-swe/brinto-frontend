import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"
import {
  readOwnerEducation,
  readPublicEducation,
  saveEducationLogo,
} from "../data/education-api.ts"

const require = createRequire(import.meta.url)
const id = "a7070822b5f144fee6839a57"
const logo = {
  assetId: "a".repeat(24),
  imageUrl: "https://i.ibb.co/fixture/logo.png",
  width: 120,
  height: 60,
  mimeType: "image/png",
  fileSize: 200,
}
const entry = {
  id,
  institution: "Yangzhou University",
  degree: "Master of Engineering",
  current: true,
  logo,
}

test("education client reloads saved metadata, replaces and removes logos with same-origin requests", async (t) => {
  let saved = null
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store")
    if (options.method === "PATCH") {
      assert.equal(url, `/api/admin/education/${id}/logo`)
      const body = JSON.parse(options.body)
      assert.deepEqual(Object.keys(body), ["assetId"])
      saved = body.assetId ? { ...logo, assetId: body.assetId } : null
      return Response.json({ item: { ...entry, logo: saved } })
    }
    assert.equal(url, "/api/admin/education")
    return Response.json({ items: [{ ...entry, logo: saved }] })
  })
  for (const assetId of [logo.assetId, "b".repeat(24), null]) {
    assert.equal(
      (await saveEducationLogo(id, assetId)).logo?.assetId ?? null,
      assetId
    )
    assert.equal((await readOwnerEducation())[0].logo?.assetId ?? null, assetId)
  }
  assert.equal(mock.mock.callCount(), 6)
})

test("public Education renders only API records, uses the original logo URL and has no static outage fallback", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://localhost:5000/api/education")
    assert.equal(options.cache, "no-store")
    return Response.json(
      { error: "Education is unavailable." },
      { status: 503 }
    )
  })
  await assert.rejects(
    readPublicEducation("http://localhost:5000"),
    /unavailable/
  )
  const output = ts.transpileModule(
    readFileSync(
      new URL("../components/sections/education-section.tsx", import.meta.url),
      "utf8"
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }
  ).outputText
  const exports = {}
  new Function("require", "exports", output)((specifier) => {
    if (specifier === "@/components/shared/portfolio-ui")
      return { SectionHeading: () => null }
    if (specifier === "next/image")
      return {
        __esModule: true,
        default: ({ src, unoptimized }) =>
          createElement("span", {
            "data-image": src,
            "data-unoptimized": unoptimized,
          }),
      }
    return require(specifier)
  }, exports)
  const render = (records) =>
    renderToStaticMarkup(createElement(exports.EducationSection, { records }))
  assert.match(
    render([entry]),
    /data-image="https:\/\/i\.ibb\.co\/fixture\/logo\.png" data-unoptimized="true"/
  )
  assert.match(render([{ ...entry, logo: null }]), /<svg/)
  assert.match(render(null), /temporarily unavailable/)
  assert.doesNotMatch(
    render(null),
    /Master of Engineering|Bachelor of Engineering/
  )
  assert.match(render([]), /No academic records/)
})
