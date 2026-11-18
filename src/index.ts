import { Env, err } from "./responses";
import { handleUpload } from "./handlers/upload";
import { handleList } from "./handlers/list";
import { handleImage } from "./handlers/image";
import { handleDelete } from "./handlers/del";
import { handleShareCreate, handleSharedItem } from "./handlers/share";
import { galleryDemoHTML, galleryHTML } from "./gallery/page";
import { manifestJSON } from "./gallery/manifest";
import { swJS } from "./gallery/sw";
import { aboutHTML, llmsTXT, robotsTXT, siteOrigin, sitemapXML } from "./about";
import { OG_IMAGE_BASE64, OG_IMAGE_PATH } from "./og-image";

let ogImage: Uint8Array | undefined;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const m = request.method;
    const isDemo = env.DEMO_MODE === "1";

    if (pathname === "/about/" && (m === "GET" || m === "HEAD")) {
      return new Response(null, { status: 308, headers: { location: "/about" } });
    }
    if (["/about", "/robots.txt", "/sitemap.xml", "/llms.txt"].includes(pathname)) {
      if (m !== "GET" && m !== "HEAD") return err(405, "method not allowed");
      const origin = siteOrigin(env);
      const body = pathname === "/about" ? aboutHTML(origin)
        : pathname === "/robots.txt" ? robotsTXT(isDemo, origin)
        : pathname === "/llms.txt" ? llmsTXT(origin) : sitemapXML(isDemo, origin);
      const contentType = pathname === "/about" ? "text/html"
        : pathname === "/sitemap.xml" ? "application/xml" : "text/plain";
      return new Response(m === "HEAD" ? null : body, {
        headers: {
          "content-type": `${contentType}; charset=utf-8`,
          "cache-control": "public, max-age=300",
          ...(pathname === "/about" && !isDemo ? { "x-robots-tag": "noindex, follow" } : {}),
        },
      });
    }

    // The /about share picture. Only the demo serves it: every instance's /about points its
    // og:image at the canonical (demo) origin, so a private pool has no reason to answer here.
    if (pathname === OG_IMAGE_PATH && isDemo) {
      if (m !== "GET" && m !== "HEAD") return err(405, "method not allowed");
      ogImage ??= Uint8Array.from(atob(OG_IMAGE_BASE64), (c) => c.charCodeAt(0));
      return new Response(m === "HEAD" ? null : ogImage, {
        headers: {
          "content-type": "image/jpeg",
          "content-length": String(ogImage.byteLength),
          "cache-control": "public, max-age=86400",
        },
      });
    }

    if (pathname === "/" && m === "GET") {
      // On the demo deployment, flip the frontend into read-only demo chrome.
      const html = env.DEMO_MODE === "1" ? galleryDemoHTML(siteOrigin(env)) : galleryHTML;
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (pathname === "/manifest.webmanifest" && m === "GET") {
      return new Response(manifestJSON, { headers: { "content-type": "application/manifest+json" } });
    }
    if (pathname === "/sw.js" && m === "GET") {
      return new Response(swJS, { headers: { "content-type": "text/javascript" } });
    }
    if (pathname === "/api/upload") {
      return m === "POST" ? handleUpload(request, env) : err(405, "method not allowed");
    }
    if (pathname === "/api/list") {
      return m === "GET" ? handleList(request, env) : err(405, "method not allowed");
    }
    if (pathname.startsWith("/i/")) {
      const id = decodeURIComponent(pathname.slice("/i/".length));
      return m === "GET" ? handleImage(request, env, id) : err(405, "method not allowed");
    }
    if (pathname.startsWith("/api/img/")) {
      const id = decodeURIComponent(pathname.slice("/api/img/".length));
      return m === "DELETE" ? handleDelete(request, env, id) : err(405, "method not allowed");
    }
    if (pathname.startsWith("/api/share/")) {
      const id = decodeURIComponent(pathname.slice("/api/share/".length));
      return m === "POST" ? handleShareCreate(request, env, id) : err(405, "method not allowed");
    }
    if (pathname.startsWith("/s/")) {
      const id = decodeURIComponent(pathname.slice("/s/".length));
      return m === "GET" ? handleSharedItem(request, env, id) : err(405, "method not allowed");
    }
    return err(404, "not found");
  },
} satisfies ExportedHandler<Env>;
