const fs = require("fs"),
  e = require("esbuild"),
  { execFileSync } = require("child_process");
const images = Array.from(
  { length: 9 },
  (_, i) =>
    "data:image/webp;base64," +
    fs.readFileSync("public/" + i + ".webp").toString("base64"),
);
const js = e.buildSync({
  stdin: {
    contents:
      fs
        .readFileSync("app/page.tsx", "utf8")
        .replace(
          '"/" + (s.id % 9) + ".webp"',
          JSON.stringify(images) + "[s.id%9]",
        ) +
      '\nimport {createRoot} from "react-dom/client";createRoot(document.querySelector("#app")).render(<Page/>)',
    resolveDir: process.cwd() + "/app",
    loader: "tsx",
  },
  bundle: true,
  write: false,
  jsx: "automatic",
  minify: true,
}).outputFiles[0].text;
const data = JSON.parse(
  execFileSync("python3", ["server/collect.py", "snapshot"], {
    maxBuffer: 10000000,
  }),
);
const css = fs
  .readdirSync(".next/static/css")
  .filter((x) => x.endsWith(".css"))
  .map((x) => fs.readFileSync(".next/static/css/" + x, "utf8"))
  .join("")
  .replaceAll("/5.webp", images[5]);
fs.writeFileSync(
  "../WORLDVIEW-news.html",
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WORLDVIEW · 实采快照</title><style>' +
    css +
    '</style><div id="app"></div><script>window.WORLDVIEW_SNAPSHOT=' +
    JSON.stringify(data).replaceAll("<", "\\u003c") +
    ";" +
    js +
    "</script></html>",
);
