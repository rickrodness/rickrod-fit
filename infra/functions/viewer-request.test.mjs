import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "viewer-request.js"), "utf8");
const handler = new Function(`${source}\nreturn handler;`)();

function request(uri, host = "rickrod.fit", querystring = {}) {
  return handler({
    request: {
      uri,
      headers: { host: { value: host } },
      querystring,
    },
  });
}

test("appends index.html for extensionless paths", () => {
  assert.equal(request("/").uri, "/index.html");
  assert.equal(request("/about").uri, "/about/index.html");
  assert.equal(request("/about/").uri, "/about/index.html");
  assert.equal(request("/blog/tag/aws").uri, "/blog/tag/aws/index.html");
});

test("leaves real files alone", () => {
  assert.equal(request("/feed.xml").uri, "/feed.xml");
  assert.equal(request("/_next/static/chunk.js").uri, "/_next/static/chunk.js");
  assert.equal(request("/about/index.html").uri, "/about/index.html");
  assert.equal(request("/og.png").uri, "/og.png");
});

test("redirects only the www host to the apex", () => {
  const redirected = request("/projects/", "www.rickrod.fit", {
    role: { value: "swe" },
  });
  assert.equal(redirected.statusCode, 301);
  assert.equal(redirected.headers.location.value, "https://rickrod.fit/projects/?role=swe");
  assert.match(redirected.headers["strict-transport-security"].value, /includeSubDomains/);

  const apex = request("/projects/", "rickrod.fit");
  assert.equal(apex.uri, "/projects/index.html");
  assert.equal(apex.statusCode, undefined);

  const other = request("/", "evil.example");
  assert.equal(other.uri, "/index.html");
  assert.equal(other.statusCode, undefined);
});

test("preserves multi-value query strings and does not follow the host header", () => {
  const redirected = request("/contact/", "WWW.rickrod.fit", {
    tag: { value: "a", multiValue: [{ value: "a" }, { value: "b c" }] },
  });
  assert.equal(
    redirected.headers.location.value,
    "https://rickrod.fit/contact/?tag=a&tag=b%20c",
  );
});

test("refuses to rewrite a dotted path segment that looks like traversal", () => {
  const untouched = request("/../secret");
  assert.equal(untouched.uri, "/../secret");
});
