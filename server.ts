import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const html = {
  file: new URL("./dist/index.html", import.meta.url),
  type: "text/html; charset=utf-8",
};
const assets = new Map([
  ["/", html],
  ["/index.html", html],
  ...["division.js", "render.js"].map((file) => [
    `/${file}`,
    { file: new URL(`./dist/${file}`, import.meta.url), type: "text/javascript; charset=utf-8" },
  ] as const),
  [
    "/styles.css",
    { file: new URL("./dist/styles.css", import.meta.url), type: "text/css; charset=utf-8" },
  ],
  [
    "/app.js",
    {
      file: new URL("./dist/app.js", import.meta.url),
      type: "text/javascript; charset=utf-8",
    },
  ],
]);

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  const asset = assets.get(request.url?.split("?", 1)[0] ?? "");
  if (!asset) {
    response.writeHead(404).end();
    return;
  }

  let content;
  try {
    content = await readFile(asset.file);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    response.writeHead(500).end();
    return;
  }

  response.writeHead(200, {
    "Content-Type": asset.type,
    "Content-Length": content.length,
  });
  response.end(request.method === "HEAD" ? undefined : content);
});

const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);
server.listen(port, host, () => {
  const address = server.address();
  if (address && typeof address === "object") {
    console.log(`División paso a paso: http://${host}:${address.port}`);
  }
});
