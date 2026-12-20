// Bundle the local production build as a single offline file for design review.
import fs from "node:fs";
const source = fs.readFileSync("dist/index.html", "utf8");
const read = (path) => fs.readFileSync("dist/" + path, "utf8");
const model = fs.readFileSync("dist/heart.glb").toString("base64");
let code = "";
const html = source
  .replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, p) => {
    code = read(p);
    return "";
  })
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)">/,
    (_, p) => "<style>" + read(p) + "</style>",
  )
  .replace(
    "</body>",
    () =>
      '<script>window.heartModel="data:model/gltf-binary;base64,' +
      model +
      '"</script><script type="module">' +
      code.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
if (!code || html.match(/(?:href|src)="\.\/assets\//))
  throw Error("Expected a single CSS and JS bundle");
const credits = fs
  .readFileSync("THIRD_PARTY_NOTICES.txt", "utf8")
  .replaceAll("-->", "-- >");
fs.writeFileSync(
  process.argv[2] || "dist/Lub-Dub.html",
  html + "\n<!--\n" + credits + "\n-->",
);
