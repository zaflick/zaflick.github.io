// Runs after `next build` in build:live (PageSpeed, 1 Dec 2026).
//
// Next writes its JS as <script async> tags. On a fast connection they all arrive and run before
// the first paint, and PageSpeed's simulated 4G then charges every byte of them to the hero
// image (LCP). This rewrites each exported page so the same files are requested only once the
// first paint is on screen. Preloading them instead doesn't help: Lighthouse counts every
// preloaded script against LCP even when it runs later. Measured locally (Lighthouse 13.6,
// mobile): LCP 2.4 s -> 1.4 s, and time to interactive also drops, since the hero and fonts no
// longer share the connection with the JS.
//
// Usage: node scripts/defer-next-scripts.mjs [outDir]   (default: out)
import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve(process.argv[2] || "out");
const TAG = /<script src="([^"]*\/_next\/static\/chunks\/[^"]+\.js)" async=""><\/script>/g;
const PRELOAD = /<link rel="preload" as="script"(?: fetchPriority="low")? href="([^"]*\/_next\/static\/chunks\/[^"]+\.js)"\/>/g;
const MARK = "data-zf-defer";

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "_next" ? [] : htmlFiles(p);
    return e.name.endsWith(".html") ? [p] : [];
  });
}

// Runs the scripts once the browser reports the first contentful paint, which it does after the
// frame has reached the screen (a requestAnimationFrame is too early: the frame isn't presented
// yet). The 1 s fallback covers background tabs, which don't paint, and browsers without
// paint timing.
const loader = (urls) =>
  `<script ${MARK}="">(function(){var s=${JSON.stringify(urls)},d=0;function go(){if(d)return;d=1;for(var i=0;i<s.length;i++){var e=document.createElement("script");e.src=s[i];e.async=true;document.head.appendChild(e)}}try{new PerformanceObserver(function(l){if(l.getEntries().some(function(e){return e.name==="first-contentful-paint"}))setTimeout(go,0)}).observe({type:"paint",buffered:true})}catch(x){go()}setTimeout(go,1000)})();</script>`;

let changed = 0;
for (const file of htmlFiles(outDir)) {
  let html = fs.readFileSync(file, "utf8");
  if (html.includes(MARK)) continue; // already done
  const urls = [];
  html = html.replace(TAG, (_, src) => {
    urls.push(src);
    return "\u0000";
  });
  if (!urls.length) continue;
  // Next also preloads the page's own chunk; drop that too, for the reason above.
  html = html.replace(PRELOAD, (tag, src) => (urls.includes(src) ? "" : tag));
  let first = true;
  html = html.replace(/\u0000/g, () => {
    if (!first) return "";
    first = false;
    return loader(urls);
  });
  const headEnd = html.indexOf("</head>");
  if (headEnd < 0 || html.indexOf(MARK) > headEnd) throw new Error(`${file}: Next's scripts were not in <head>; layout changed?`);
  fs.writeFileSync(file, html);
  changed++;
}
console.log(`defer-next-scripts: ${changed} pages`);
