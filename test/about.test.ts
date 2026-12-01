import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { Env } from "../src/responses";

const demoEnv = { ...(env as Env), DEMO_MODE: "1" };
const origin = "https://shotsync-demo.defiabell.workers.dev";

describe("public product page", () => {
  it("serves useful content and metadata without executing JavaScript or providing a token", async () => {
    const res = await worker.fetch(new Request(`${origin}/about`), demoEnv);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBeNull();
    expect(html).toContain(`<link rel="canonical" href="${origin}/about">`);
    expect(html).toContain("共享 token");
    expect(html).toContain("30 天删除需要你配置 R2 生命周期规则");
    expect(html).toContain('href="https://github.com/Defiabell/shotsync"');
    expect(html).not.toContain("test-token");
    const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(1);
    expect(scripts[0][1]).toContain('type="application/ld+json"');
    const graph = JSON.parse(scripts[0][2])["@graph"] as Array<Record<string, unknown>>;
    expect(graph.map((n) => n["@type"])).toEqual(["WebSite", "Person", "WebApplication"]);
    expect(graph[0].url).toBe(`${origin}/`);
    expect(graph[1].sameAs).toContain("https://github.com/Defiabell");
    expect(graph[2].url).toBe(`${origin}/about`);
  });

  it("serves llms.txt as plain text with the product links", async () => {
    const res = await worker.fetch(new Request(`${origin}/llms.txt`), demoEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const text = await res.text();
    expect(text.startsWith("# shotsync\n")).toBe(true);
    expect(text).toContain(`](${origin}/about)`);
    expect(text).toContain("https://github.com/Defiabell/shotsync");
  });

  it("adds canonical and Open Graph tags to the demo gallery only", async () => {
    const demo = await (await worker.fetch(new Request(`${origin}/`), demoEnv)).text();
    expect(demo).toContain(`<link rel="canonical" href="${origin}/">`);
    expect(demo).toContain(`<meta property="og:url" content="${origin}/">`);
    expect(demo).toContain(`<meta property="og:image" content="${origin}/og.jpg">`);
    expect(demo).toContain("<title>shotsync 只读演示");
    expect(demo).toContain('id="about-demo"');
    const ld = demo.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
    expect(JSON.parse(ld)["@graph"].map((n: { "@type": string }) => n["@type"])).toEqual(["WebSite", "Person", "WebApplication"]);
    expect(demo.match(/<h1\b/g)).toHaveLength(1);
    const priv = await (await worker.fetch(new Request("https://private.example/"), env as Env)).text();
    expect(priv).not.toContain('rel="canonical"');
    expect(priv).not.toContain("og:url");
    expect(priv).not.toContain("og:image");
    expect(priv).not.toContain("ld+json");
    expect(priv).not.toContain("about-demo");
    expect(priv).toContain("<title>shotsync</title>");
  });

  it("only lists the public product page in the demo sitemap", async () => {
    const res = await worker.fetch(new Request(`${origin}/sitemap.xml`), demoEnv);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const xml = await res.text();
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual([`${origin}/about`]);
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    const robots = await worker.fetch(new Request(`${origin}/robots.txt`), demoEnv);
    expect(robots.headers.get("content-type")).toContain("text/plain");
    const text = await robots.text();
    expect(text).toContain(`Sitemap: ${origin}/sitemap.xml`);
    for (const path of ["/api/", "/i/", "/s/"]) expect(text).toContain(`Disallow: ${path}`);
    expect(text).not.toContain("Disallow: /about");
  });

  it("keeps private instances out of the index and their sitemaps empty", async () => {
    const res = await worker.fetch(new Request("https://private.example/about"), env as Env);
    expect(res.headers.get("x-robots-tag")).toBe("noindex, follow");
    await res.text();
    const sitemap = await worker.fetch(new Request("https://private.example/sitemap.xml"), env as Env);
    expect(await sitemap.text()).not.toContain("<loc>");
    const api = await worker.fetch(new Request("https://private.example/api/list"), env as Env);
    expect(api.status).toBe(401);
    await api.text();
  });

  it("preserves the gallery at / with a discoverable product link", async () => {
    for (const e of [env as Env, demoEnv]) {
      const res = await worker.fetch(new Request(`${origin}/`), e);
      const html = await res.text();
      expect(html).toContain('id="grid"');
      expect(html).toContain('href="/about"');
      expect(html).toContain('<meta name="robots" content="noindex, follow">');
    }
  });

  it("gives /about a large share picture that the demo actually serves", async () => {
    const html = await (await worker.fetch(new Request(`${origin}/about`), demoEnv)).text();
    expect(html).toContain(`<meta property="og:image" content="${origin}/og.jpg">`);
    expect(html).toContain('<meta property="og:image:width" content="1200">');
    expect(html).toContain('<meta property="og:image:height" content="630">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toContain(`<meta name="twitter:image" content="${origin}/og.jpg">`);
    const res = await worker.fetch(new Request(`${origin}/og.jpg`), demoEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    // JPEG SOF0 marker carries the frame size: find it and read height/width.
    const sof = bytes.findIndex((b, i) => b === 0xff && bytes[i + 1] === 0xc0);
    expect(sof).toBeGreaterThan(0);
    const height = (bytes[sof + 5] << 8) | bytes[sof + 6];
    const width = (bytes[sof + 7] << 8) | bytes[sof + 8];
    expect([width, height]).toEqual([1200, 630]);
    const head = await worker.fetch(new Request(`${origin}/og.jpg`, { method: "HEAD" }), demoEnv);
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    const priv = await worker.fetch(new Request("https://private.example/og.jpg"), env as Env);
    expect(priv.status).toBe(404);
    await priv.text();
  });

  it("points every declaration at CANONICAL_ORIGIN on whichever host is asked", async () => {
    const canonical = "https://demo.example.com";
    const aliased = { ...demoEnv, CANONICAL_ORIGIN: canonical };
    for (const host of [origin, canonical]) {
      const about = await (await worker.fetch(new Request(`${host}/about`), aliased)).text();
      expect(about).toContain(`<link rel="canonical" href="${canonical}/about">`);
      expect(about).toContain(`<meta property="og:url" content="${canonical}/about">`);
      expect(about).toContain(`<meta property="og:image" content="${canonical}/og.jpg">`);
      expect(about).toContain(`href="${canonical}/">查看只读演示`);
      const graph = JSON.parse(about.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"];
      expect(graph[0].url).toBe(`${canonical}/`);
      expect(graph[2].url).toBe(`${canonical}/about`);
      expect(about).not.toContain("shotsync-demo.defiabell.workers.dev");
      const xml = await (await worker.fetch(new Request(`${host}/sitemap.xml`), aliased)).text();
      expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual([`${canonical}/about`]);
      const robots = await (await worker.fetch(new Request(`${host}/robots.txt`), aliased)).text();
      expect(robots).toContain(`Sitemap: ${canonical}/sitemap.xml`);
      const llms = await (await worker.fetch(new Request(`${host}/llms.txt`), aliased)).text();
      expect(llms).toContain(`Site: ${canonical}/`);
      expect(llms).not.toContain("shotsync-demo.defiabell.workers.dev");
      const gallery = await (await worker.fetch(new Request(`${host}/`), aliased)).text();
      expect(gallery).toContain(`<link rel="canonical" href="${canonical}/">`);
    }
  });

  it("keeps the built-in demo origin when CANONICAL_ORIGIN is unset or malformed", async () => {
    for (const e of [env as Env, { ...(env as Env), CANONICAL_ORIGIN: "not a url" }]) {
      const about = await worker.fetch(new Request("https://private.example/about"), e);
      expect(about.status).toBe(200);
      expect(await about.text()).toContain(`<link rel="canonical" href="${origin}/about">`);
    }
  });

  it("normalizes trailing slashes, supports HEAD, and rejects writes", async () => {
    const redirect = await worker.fetch(new Request(`${origin}/about/`), demoEnv);
    expect(redirect.status).toBe(308);
    expect(redirect.headers.get("location")).toBe("/about");
    for (const path of ["/about", "/robots.txt", "/sitemap.xml", "/llms.txt"]) {
      const head = await worker.fetch(new Request(`${origin}${path}`, { method: "HEAD" }), demoEnv);
      expect(head.status).toBe(200);
      expect(await head.text()).toBe("");
      const post = await worker.fetch(new Request(`${origin}${path}`, { method: "POST" }), demoEnv);
      expect(post.status).toBe(405);
      await post.text();
    }
  });
});
