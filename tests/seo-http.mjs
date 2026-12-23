// See seo-http.md for the isolated build and browser setup.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { chromium } from "playwright";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:43210");
assert.equal(base.hostname, "127.0.0.1");
const verificationMode = process.argv[3] ?? "unset";
assert(["production", "preview", "unset"].includes(verificationMode));
const verificationToken = "synthetic-seo-verification-token";
const supabase = new URL("http://127.0.0.1:43219");
const canonical = "https://mkro-uppend.vercel.app/";
const marker = "Synthetic private SEO fixture";
const privateNotes = "Synthetic cloud-only application notes";
const created = "2026-12-01T12:00:00.000Z";
const user = { id: "00000000-0000-4000-8000-000000000010" };
const record = {
  id: "00000000-0000-4000-8000-000000000011",
  user_id: user.id,
  company_name: marker,
  role: "Fixture reviewer",
  notes: privateNotes,
  status: "draft",
  created_at: created,
  updated_at: created,
};
const session = Buffer.from(JSON.stringify({
  access_token: "synthetic-local-session",
  refresh_token: "synthetic-local-refresh",
  expires_at: Math.floor(Date.now() / 1000) + 3600,
})).toString("base64url");
const cookie = { cookie: `sb-127-auth-token=base64-${session}` };
const received = [];
const fixture = createServer((req, res) => {
  const url = new URL(req.url, supabase);
  received.push(url.pathname);
  const authenticated = req.headers.authorization === "Bearer synthetic-local-session";
  let body;

  if (authenticated && url.pathname === "/auth/v1/user") {
    body = user;
  }
  if (
    authenticated && url.pathname === "/rest/v1/applications" &&
    url.searchParams.get("id") === `eq.${record.id}` &&
    url.searchParams.get("user_id") === `eq.${user.id}`
  ) {
    body = record;
  }

  res.writeHead(body ? 200 : 401, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body ?? { message: "Unexpected synthetic fixture request" }));
});

await new Promise((resolve, reject) => {
  fixture.once("error", reject);
  fixture.listen(Number(supabase.port), supabase.hostname, resolve);
});

const request = (path, options) =>
  fetch(new URL(path, base), { redirect: "manual", ...options });
const parse = (page, html) => page.evaluate((source) => {
  const doc = new DOMParser().parseFromString(source, "text/html");
  const metadata = Object.create(null);
  for (const tag of doc.querySelectorAll("meta[name], meta[property]")) {
    const keys = new Set([tag.getAttribute("name"), tag.getAttribute("property")]);
    for (const key of keys) {
      if (key) (metadata[key.toLowerCase()] ??= []).push(tag.getAttribute("content"));
    }
  }
  return {
    metadata,
    canonicals: Array.from(doc.querySelectorAll('link[rel~="canonical" i]'), (link) => link.getAttribute("href")),
    icons: Array.from(doc.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]'), (link) => link.getAttribute("href")),
    structured: Array.from(doc.querySelectorAll('script[type="application/ld+json"]'), (script) => JSON.parse(script.textContent)),
    titles: Array.from(doc.querySelectorAll("title"), (tag) => tag.textContent),
  };
}, html);

function oneMeta(metadata, key) {
  const values = metadata[key] ?? [];
  assert.equal(values.length, 1, `Expected exactly one ${key} tag`);
  assert(values[0], `Expected a value for ${key}`);
  return values[0];
}

function assertUtility({ metadata, canonicals, structured, titles }) {
  assert.equal(titles.length, 1);
  assert((metadata.description?.length ?? 0) <= 1, "Duplicate utility description");
  assert.match(oneMeta(metadata, "robots"), /\bnoindex\b/);
  assert.deepEqual(canonicals, []);
  assert.deepEqual(structured, []);
  assert(!Object.keys(metadata).some((key) => /^(og:|twitter:|google-site-verification$)/.test(key)));
  const serialized = JSON.stringify({ metadata, titles });
  assert(!serialized.includes(marker));
  assert(!serialized.includes(privateNotes));
}

let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.route("**/*", (route) => {
    const { origin } = new URL(route.request().url());
    return origin === base.origin || origin === supabase.origin ? route.continue() : route.abort();
  });

  for (const path of ["/", `/?utm_source=${encodeURIComponent(marker)}`]) {
    const response = await request(path);
    assert.equal(response.status, 200);
    const { metadata, canonicals, icons, structured, titles } = await parse(page, await response.text());
    const image = new URL("/images/uppend-social-v1.png", canonical).href;
    const title = "Uppend — AI-Powered Job Application Tracker";
    const description = oneMeta(metadata, "description");
    const alt = oneMeta(metadata, "og:image:alt");
    assert.deepEqual(titles, [title]);
    assert.equal(canonicals.length, 1);
    assert(canonicals[0], "Expected a canonical href");
    assert.equal(new URL(canonicals[0]).href, canonical);
    assert.equal(metadata.robots, undefined);
    assert.deepEqual(
      metadata["google-site-verification"] ?? [],
      verificationMode === "production" ? [verificationToken] : [],
    );
    const social = {
      "og:type": "website",
      "og:site_name": "Uppend",
      "og:title": title,
      "og:description": description,
      "og:image": image,
      "og:image:type": "image/png",
      "og:image:width": "1200",
      "og:image:height": "630",
      "twitter:card": "summary_large_image",
      "twitter:title": title,
      "twitter:description": description,
      "twitter:image": image,
      "twitter:image:alt": alt,
    };
    for (const [key, value] of Object.entries(social)) {
      assert.equal(oneMeta(metadata, key), value, key);
    }
    assert.equal(new URL(oneMeta(metadata, "og:url")).href, canonical);
    assert(!JSON.stringify({ metadata, structured }).includes(marker));
    assert.deepEqual(structured, [{
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${canonical}#website`,
      name: "Uppend",
      url: canonical,
      creator: {
        "@type": "Person",
        "@id": `${canonical}#creator`,
        name: "Marcus Oliver",
        sameAs: ["https://github.com/mematello", "https://marcusoliver.is-a.dev/"],
      },
    }]);
    assert(icons.some((path) => path.startsWith("/icon.jpg")));
    assert(icons.some((path) => path.startsWith("/apple-icon.jpg")));
    for (const icon of [...icons, "/favicon.ico"]) {
      const asset = await request(icon, { method: "HEAD" });
      assert.equal(asset.status, 200);
      assert.match(asset.headers.get("content-type"), /^image\//);
    }
  }
  console.log("PASS singleton titles, descriptions, canonicals, and social tags; WebSite and icons");
  console.log(`PASS Google verification metadata (${verificationMode})`);

  const asset = await request("/images/uppend-social-v1.png");
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get("content-type"), "image/png");
  const png = Buffer.from(await asset.arrayBuffer());
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert(png.length < 300_000);
  for (const method of ["GET", "HEAD"]) {
    const retired = await request("/images/dashboard.png", { method });
    assert.equal(retired.status, 404, method);
    assert.equal(retired.headers.get("location"), null);
    assert.match(retired.headers.get("content-type"), /^text\/html\b/);
    if (method === "HEAD") assert.equal(await retired.text(), "");
  }
  console.log(`PASS approved PNG (${png.length} bytes) and retired path GET/HEAD 404 with no redirect`);

  for (const [path, mime] of [["/robots.txt", "text/plain"], ["/sitemap.xml", "application/xml"]]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await request(`${path}?check=1`, { method });
      assert.equal(response.status, 200);
      assert(response.headers.get("content-type").startsWith(mime));
      if (method === "HEAD") assert.equal(await response.text(), "");
    }
  }
  const robots = await (await request("/robots.txt")).text();
  assert.match(robots, /User-Agent: \*\s+Allow: \//i);
  assert(robots.includes(`Sitemap: ${canonical}sitemap.xml`));
  const sitemap = await (await request("/sitemap.xml")).text();
  assert.deepEqual(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]), [canonical]);
  assert(!sitemap.includes("<lastmod>"));
  console.log("PASS anonymous GET/HEAD, robots policy, and homepage-only sitemap");

  for (const path of ["/robots.txt.bak", "/sitemap.xml/extra", "/x/robots.txt", "/Robots.txt", "/settings", "/migrate", "/onboarding"]) {
    const res = await request(path);
    assert.equal(res.status, 307, path);
    assert.equal(new URL(res.headers.get("location"), base).pathname, "/login", path);
  }
  for (const path of ["/api/robots.txt", "/api/sitemap.xml", "/api/extract", "/api/models"]) {
    assert.equal((await request(path)).status, 401, path);
  }
  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    const res = await request(path, { method: "POST" });
    assert.equal(res.status, 307);
    assert.equal(new URL(res.headers.get("location"), base).pathname, "/login");
  }
  console.log("PASS crawler near misses, excluded methods, guest redirects and API 401 responses");

  for (const path of ["/login", "/signup", "/privacy", "/terms", "/dashboard", "/new", "/applications/local_seo_fixture", "/archives", "/archives/local_arc_seo_fixture"]) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    assertUtility(await parse(page, await res.text()));
  }
  const login = await request(`/login?message=${encodeURIComponent(marker)}`);
  assertUtility(await parse(page, await login.text()));
  assert.deepEqual(received, [], "Anonymous requests should not reach the Supabase fixture");

  const signedInHome = await request("/", { headers: cookie });
  assert.equal(signedInHome.status, 307);
  assert.equal(new URL(signedInHome.headers.get("location"), base).pathname, "/dashboard");
  const detailPath = `/applications/${record.id}`;
  const signedInDetail = await request(detailPath, { headers: cookie });
  assert.equal(signedInDetail.status, 200);
  const cacheControl = signedInDetail.headers.get("cache-control");
  const directives = cacheControl?.toLowerCase().split(",").map((value) => value.trim()) ?? [];
  assert(directives.includes("private") && directives.includes("no-store"), cacheControl);
  assert(!directives.some((value) => /^(public|s-maxage)(?:=|$)/.test(value)), cacheControl);
  const privateHtml = await signedInDetail.text();
  const requestsBeforeAnonymousDetail = received.length;
  const anonymousDetail = await request(detailPath);
  assert.equal(anonymousDetail.status, 200);
  const anonymousHtml = await anonymousDetail.text();
  assert.equal(received.length, requestsBeforeAnonymousDetail, "Guest reached the Supabase fixture");
  assert(privateHtml.includes(marker), "The scoped synthetic record should render in the private page");
  assert(privateHtml.includes(privateNotes));
  assert(!anonymousHtml.includes(marker), "Cloud company leaked into the guest response");
  assert(!anonymousHtml.includes(privateNotes), "Cloud notes leaked into the guest response");
  assert(!anonymousHtml.includes(user.id), "Cloud user ID leaked into the guest response");
  assertUtility(await parse(page, privateHtml));
  assertUtility(await parse(page, anonymousHtml));
  assert(received.includes("/rest/v1/applications"));
  console.log(`PASS authenticated detail Cache-Control: ${cacheControl}`);
  console.log("PASS immediate same-URL anonymous detail omits the cloud record and makes no Supabase request");
  console.log("PASS group noindex, authenticated redirect and scoped detail, and private-data exclusion from metadata");

  await page.goto(new URL("/login", base).href);
  const local = { ...record, id: "local_seo_fixture" };
  delete local.user_id;
  delete local.notes;
  await page.evaluate(async ({ local, created }) => {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open("uppend_local", 3);
      open.onupgradeneeded = () => {
        open.result.createObjectStore("applications", { keyPath: "id" });
        open.result.createObjectStore("archives", { keyPath: "id" });
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction(["applications", "archives"], "readwrite");
      tx.objectStore("applications").put(local);
      tx.objectStore("archives").put({
        id: "local_arc_seo_fixture",
        name: "Synthetic private SEO archive",
        item_count: 0,
        items: [],
        created_at: created,
      });
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, { local, created });
  await page.goto(new URL("/dashboard", base).href);
  await page.getByText(marker, { exact: true }).first().waitFor();
  await page.goto(new URL(`/applications/${local.id}`, base).href);
  await page.getByRole("heading", { name: `Fixture reviewer at ${marker}` }).waitFor();
  assertUtility(await parse(page, await page.content()));
  await page.goto(new URL("/archives/local_arc_seo_fixture", base).href);
  await page.getByRole("heading", { name: "Synthetic private SEO archive" }).waitFor();
  assertUtility(await parse(page, await page.content()));
  console.log("PASS browser IndexedDB dashboard, application detail, and archive detail");
} finally {
  if (browser) await browser.close();
  fixture.close();
}
