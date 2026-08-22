/**
 * Сборка для Netlify:
 * 1) js/main.js — один файл скриптов (кешируется отдельно)
 * 2) home.css уже внутри styles.css
 * index.html остаётся лёгким (~15 KB) — быстрая загрузка
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const parts = ["js/pricing.js", "js/backend.js", "app.js"];
const out = path.join(root, "js", "main.js");
const htmlPath = path.join(root, "index.html");

const MARK_START = "<!-- inject:main-js -->";
const MARK_END = "<!-- /inject:main-js -->";

const jsContent =
  "/* PS5 Rental bundle: pricing + backend + app */\n" +
  parts.map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n\n");

fs.writeFileSync(out, jsContent, "utf8");
console.log("OK: js/main.js (" + Math.round(jsContent.length / 1024) + " KB)");

// В index.html — внешний скрипт (не inline), чтобы HTML грузился быстро
let html = fs.readFileSync(htmlPath, "utf8");
const blockRegex = new RegExp(
  MARK_START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
    "[\\s\\S]*?" +
    MARK_END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
);

if (!blockRegex.test(html)) {
  console.error("Ошибка: маркеры inject:main-js не найдены в index.html");
  process.exit(1);
}

html = html.replace(
  blockRegex,
  `${MARK_START}\n  <script src="js/main.js" defer></script>\n  ${MARK_END}`
);
fs.writeFileSync(htmlPath, html, "utf8");
console.log("OK: index.html — внешний js/main.js (defer)");

const cssMarker = "/* —— home.css —— */";
const stylesPath = path.join(root, "styles.css");
if (!fs.readFileSync(stylesPath, "utf8").includes(cssMarker)) {
  const home = fs.readFileSync(path.join(root, "css", "home.css"), "utf8");
  fs.appendFileSync(stylesPath, "\n\n" + cssMarker + "\n" + home);
  console.log("OK: styles.css обновлён");
}
