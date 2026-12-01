import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from "./og-image";

/**
 * Where the public demo lives when the deployment does not say otherwise. Every instance's /about
 * is the same product page, so a private pool's copy (served noindex) names the demo as canonical.
 */
export const DEMO_ORIGIN = "https://shotsync-demo.defiabell.workers.dev";
export const REPO = "https://github.com/Defiabell/shotsync";

/**
 * Origin the product page, sitemap, robots, llms.txt and demo gallery declare as canonical.
 * `CANONICAL_ORIGIN` (a var, set for the demo in wrangler.toml's `[env.demo.vars]`) wins when it
 * parses as an http(s) URL, so a demo reachable on both a custom domain and workers.dev names one
 * of them. Unset — every default deployment — it is DEMO_ORIGIN, exactly as before the var existed.
 * A malformed value falls back instead of throwing, so a typo cannot take /about down.
 */
export function siteOrigin(env: { CANONICAL_ORIGIN?: string }): string {
  if (env.CANONICAL_ORIGIN) {
    try {
      const url = new URL(env.CANONICAL_ORIGIN);
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch {
      // fall back to the default below
    }
  }
  return DEMO_ORIGIN;
}

/**
 * Sitemap <lastmod> for the product page. Bump it whenever this file's page content changes;
 * it must equal `git log -1 --format=%cs -- src/about.ts`. (The Worker has no build step that
 * could read git, and a deploy-time clock would be a fake date.)
 */
export const ABOUT_LASTMOD = "2026-11-18";
export const AUTHOR = {
  "@type": "Person",
  "@id": "https://defiabell.com/#person",
  name: "Jinkun Sun",
  alternateName: "Defiabell",
  url: "https://defiabell.com/",
  sameAs: ["https://github.com/Defiabell", "https://defiabell.github.io/", "https://defiabell.pages.dev/"],
};
const englishSummary =
  "shotsync is an open-source, self-hosted image and text pool built with Cloudflare Workers and R2. " +
  "Upload a screenshot or text snippet on one device and retrieve it later on another; " +
  "a browser/PWA client with one shared access token, optional macOS and iOS Shortcut integrations.";
const title = "shotsync — 自部署的跨设备图片与文字暂存工具";
const description = "把截图、照片和文字放进自己的 Cloudflare 图片池，再从手机或电脑取走。了解 shotsync 的浏览器/PWA 用法、自部署步骤、共享 token、分享链接与数据保留限制。";

export function aboutHTML(origin: string): string {
  const productUrl = `${origin}/about`;
  const image = `${origin}${OG_IMAGE_PATH}`;
  return /* html */ `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${productUrl}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${productUrl}">
<meta property="og:site_name" content="shotsync">
<meta property="og:locale" content="zh_CN">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${OG_IMAGE_WIDTH}">
<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}">
<meta property="og:image:alt" content="shotsync：截图和文字，换台设备接着用。">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: "shotsync",
      url: `${origin}/`,
      description,
      inLanguage: ["zh-CN", "en"],
      author: { "@id": AUTHOR["@id"] },
      publisher: { "@id": AUTHOR["@id"] },
    },
    AUTHOR,
    {
      "@type": "WebApplication",
      "@id": `${productUrl}#app`,
      name: "shotsync",
      url: productUrl,
      description: englishSummary,
      image,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      license: `${REPO}/blob/main/LICENSE`,
      sameAs: REPO,
      installUrl: `${REPO}#deploy-your-own-5-min`,
      author: { "@id": AUTHOR["@id"] },
      isPartOf: { "@id": `${origin}/#website` },
    },
  ],
}).replace(/</g, "\\u003c")}</script>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #111; color: #eee; font: 17px/1.8 -apple-system, system-ui, sans-serif; }
  main, footer, nav { width: min(860px, 100%); margin: auto; padding: 24px; }
  nav { display: flex; flex-wrap: wrap; gap: 12px 24px; border-bottom: 1px solid #333; }
  a { color: #9dbdff; text-underline-offset: 4px; }
  a:focus-visible { outline: 2px solid #9dbdff; outline-offset: 4px; }
  h1 { font-size: clamp(30px, 6vw, 46px); line-height: 1.25; }
  h2 { margin-top: 2.2em; font-size: 25px; }
  h3 { font-size: 19px; }
  p, li { overflow-wrap: anywhere; }
  li { margin: 10px 0; }
  .intro { font-size: 20px; color: #d4dcec; }
  .actions { display: flex; flex-wrap: wrap; gap: 16px; margin: 28px 0; }
  .actions a { padding: 10px 18px; border: 1px solid #5475ae; border-radius: 10px; }
  .note { padding: 18px; background: #1b2230; border-radius: 12px; }
  code { font-size: .9em; background: #222; padding: 2px 5px; border-radius: 4px; }
  footer { border-top: 1px solid #333; color: #aaa; font-size: 14px; }
</style>
</head>
<body>
<nav aria-label="导航"><a href="/">打开当前图片池</a><a href="#setup">部署教程</a><a href="#faq">常见问题</a><a href="${REPO}">GitHub 源码</a></nav>
<main>
<p>开源 · 自部署 · 跨设备暂存</p>
<h1>shotsync：截图和文字，换台设备接着用。</h1>
<p class="intro">shotsync 是一个图片与文字暂存工具，可以直接使用在线版，也可以部署在自己的 Cloudflare 账号中。在电脑上传截图，稍后从手机保存；在手机发一段文字，回到电脑复制。两台设备无需同时在线，也无需连接同一个 Wi-Fi。</p>
<div class="actions"><a href="https://shotsync-hosted.defiabell.workers.dev">直接使用在线版</a><a href="${origin}/">查看只读演示</a><a href="${REPO}#deploy-your-own-5-min">部署自己的 shotsync</a></div>
<p class="note">演示站只有公开样例，不提供访客上传。自己部署是默认方式，无需注册账号或配置 Supabase；公共账号服务是另一个独立入口。</p>

<section aria-labelledby="modes"><h2 id="modes">自己部署，还是直接使用服务？</h2><p><strong>自己部署：</strong>内容存放在你自己的 Cloudflare，输入一个访问令牌即可使用，无需邮箱、账号数据库或 Supabase。</p><p><strong>公共托管服务：</strong>在运营方提供的地址注册登录，文件按账号隔离，适用运营方的限额和保留时间。<a href="https://shotsync-hosted.defiabell.workers.dev">打开在线版</a>，邮箱＋密码注册，无需邮件验证，请保存恢复码。当前限 100 个账号试用，新账号默认保留 7 天；<a href="${REPO}/blob/main/docs/hosted.md">查看可用状态与说明</a>。两种方式的账号、访问令牌和文件不互通。</p><p>手机使用在线版，可按<a href="https://shotsync-hosted.defiabell.workers.dev/mobile">手机快捷入口设置</a>添加到主屏幕，以后点图标就能进入相册。</p></section>

<section aria-labelledby="use"><h2 id="use">适合什么场景？</h2>
<ul><li>工作时截一张图，过一会儿在另一台电脑或手机取走。</li><li>把照片、链接或一段纯文字暂存在自己的池子，代替给自己发消息。</li><li>给别人发送单个内容的临时分享链接，不开放整个图片池。</li></ul>
<p>它需要互联网连接，适合个人或可信的小圈子。它不是多人网盘、长期备份服务，也不适合视频和任意类型的大文件传输。</p></section>

<section aria-labelledby="devices"><h2 id="devices">手机和电脑怎么用？</h2>
<p>主界面是浏览器中的 PWA，无需安装原生应用。手机和电脑打开同一个部署地址，输入相同的访问 token，就可以访问同一份图片和文字。当前界面使用中文。</p>
<ol><li>在电脑打开自己的 shotsync，输入部署时设置的 token。</li><li>点击「+ 图片」上传截图，或点击「✎ 文字」发送文字片段。</li><li>在手机浏览器打开相同地址并输入 token。图片池约每 20 秒自动刷新一次。</li><li>点开内容，选择「保存」或「复制」。也可以从 Safari 分享菜单添加到主屏幕。</li></ol>
<p>可选的 <a href="${REPO}/tree/main/mac">macOS 菜单栏客户端</a>支持自动上传新截图，需要 macOS 13+ 和本地构建。iPhone 上可按 <a href="${REPO}/tree/main/shortcut">iOS 快捷指令教程</a>从其他 App 分享图片到池子。</p></section>

<section aria-labelledby="setup"><h2 id="setup">如何自部署 shotsync？</h2>
<p>默认自部署后端只有一个 Cloudflare Worker 和一个 R2 存储桶，不需要 D1、Supabase 或邮件服务。你需要自己的 Cloudflare 账号、启用 R2，以及 Node.js 22+ 环境。</p>
<ol><li>从 <a href="${REPO}">GitHub 仓库</a>克隆源码，安装依赖，使用 Wrangler 登录自己的 Cloudflare 账号。</li><li>创建 R2 存储桶，使其名称与项目的 <code>wrangler.toml</code> 配置一致。</li><li>生成足够长的随机 token，通过 Wrangler secret 设置 <code>AUTH_TOKEN</code>，然后部署 Worker。</li><li>在每台设备打开部署地址，输入同一个 token。</li><li>在 R2 的 Object lifecycle rules 中设置创建 30 天后删除对象。</li></ol>
<p><strong>30 天删除需要你配置 R2 生命周期规则，Worker 本身不会自动建立这条规则。</strong>重要文件请保留其他副本。完整命令及配置以 <a href="${REPO}#deploy-your-own-5-min">仓库部署说明</a>为准。</p>
<p>代码采用 MIT 许可证。运行费用由你的 Cloudflare 用量和当前套餐决定，免费额度并不代表无限使用；部署前查看 <a href="https://developers.cloudflare.com/workers/platform/pricing/">Workers</a> 和 <a href="https://developers.cloudflare.com/r2/pricing/">R2 官方计费说明</a>。</p></section>

<section aria-labelledby="privacy"><h2 id="privacy">数据、访问权限与限制</h2>
<ul><li><strong>数据位置：</strong>自部署后，内容存放在你自己的 Cloudflare R2 中，由你的 Worker 提供访问。它仍然是云存储，不是仅在设备之间传输，也没有应用层端到端加密。</li>
<li><strong>共享 token：</strong>持有 token 的人可以查看、上传和删除整个池子的内容。没有独立用户、分级权限或团队管理。</li>
<li><strong>本机凭证：</strong>网页将 token 保存在当前浏览器的 localStorage 中。公共设备用完应退出登录。</li>
<li><strong>公开分享：</strong>单项分享链接有效期为 7 天，任何拿到链接的人都能查看该项。内容提前删除后，链接也会失效。</li>
<li><strong>大小与格式：</strong>单项主文件上限为 25 MiB。支持图片和纯文字；浏览器上传图片时会转换为 JPEG 并生成缩略图，不用于保留原始图片格式。</li>
<li><strong>保留时间：</strong>按部署说明配置后，R2 按 30 天生命周期规则清理对象。shotsync 用于暂存，不用于归档。</li></ul></section>

<section aria-labelledby="faq"><h2 id="faq">常见问题</h2>
<h3>发送设备必须一直开着吗？</h3><p>不用。上传完成后，另一台设备可以稍后通过互联网取回，直到内容被手动删除或被 R2 生命周期规则清理。</p>
<h3>能直接用公开演示同步自己的截图吗？</h3><p>不能。演示是只读样例池；自己的数据应放在自己部署的实例中。</p>
<h3>自部署需要注册账号或申请 Supabase 密钥吗？</h3><p>不需要。默认部署使用你设置的访问 token；它不是 Cloudflare API Token。账号体系只用于独立的多用户托管服务。</p>
<h3>token 泄露了怎么办？</h3><p>在自己的 Worker 上更新 <code>AUTH_TOKEN</code>，并在各设备重新输入。更新 token 也会使此前签发的分享链接失效。</p>
<h3>为什么上传后另一台设备看不到？</h3><p>先确认两台设备打开的是同一个部署地址，token 一致，上传已成功。等待一次自动刷新；如果仍失败，检查浏览器请求及 Worker 日志。仅打开网页不能完成设备间同步，内容必须先上传成功。</p></section>

<section lang="en" aria-labelledby="english"><h2 id="english">What is shotsync?</h2><p>shotsync is an open-source, self-hosted image and text pool built with Cloudflare Workers and R2. Upload a screenshot or text snippet on one device and retrieve it later on another. The browser/PWA client uses one shared access token; optional macOS and iOS Shortcut integrations are available. Configure R2 lifecycle rules for 30-day retention. The default self-hosted mode is a personal transit pool. You can also <a href="https://shotsync-hosted.defiabell.workers.dev">use the hosted service</a> with an individual account, without deploying; its quotas and retention differ.</p></section>
</main>
<footer>由 <a href="https://github.com/Defiabell">Jinkun Sun</a> 开发 · <a href="${REPO}">开源代码与使用说明</a> · 内容核对：2026-09-20</footer>
</body></html>`;
}

export function robotsTXT(isDemo: boolean, origin: string): string {
  return `User-agent: *\nDisallow: /api/\nDisallow: /i/\nDisallow: /s/\n${isDemo ? `Sitemap: ${origin}/sitemap.xml\n` : ""}`;
}

export function sitemapXML(isDemo: boolean, origin: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${isDemo ? `<url><loc>${origin}/about</loc><lastmod>${ABOUT_LASTMOD}</lastmod></url>` : ""}</urlset>`;
}

/** llms.txt (https://llmstxt.org): plain-text entry point for AI crawlers that do not run JavaScript. */
export function llmsTXT(origin: string): string {
  return `# shotsync

> ${englishSummary} Use the hosted beta without deploying, or self-host on Cloudflare's free tier in about five minutes. The read-only demo shows public samples only.

Author: Jinkun Sun (Defiabell) · https://defiabell.com/ · https://github.com/Defiabell
Site: ${origin}/
Language: Chinese UI; English product summary on the /about page

## How it works

- Open the same deployment URL on two devices and enter the same access token; both see one pool of images and text.
- Upload a screenshot or a text snippet on one device, then save or copy it on the other. Devices do not need to be online at the same time or on the same network.
- Single-item share links expire after 7 days. Each item's main file is limited to 25 MiB; images are re-encoded to JPEG with thumbnails.
- Self-hosted mode stores data in your own Cloudflare R2; configure a 30-day lifecycle rule yourself. No account database, Supabase or email service is needed.
- The hosted beta (${"https://shotsync-hosted.defiabell.workers.dev"}) adds email/password accounts, private pools and quotas; it is a separate deployment with its own retention.

## Links

- [Product overview and setup guide](${origin}/about): what shotsync is, how to use it on phone and desktop, self-hosting steps, data and access limits, FAQ
- [Read-only demo gallery](${origin}/): public sample pool, uploads disabled
- [Hosted beta](https://shotsync-hosted.defiabell.workers.dev): sign up with email and password, 100-account limit
- [Source code (GitHub, MIT)](${REPO}): Cloudflare Worker + R2, deployment instructions in the README
- [Author](https://defiabell.com/): Jinkun Sun (Defiabell), all personal projects
`;
}
