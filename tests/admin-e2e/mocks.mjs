import { createServer } from "node:http";
import { matomoAnswer } from "../fixtures/admin/matomo.mjs";

/** The two services the admin panels read besides the database: the bot's internal API and Matomo, on localhost. */

const json = (response, status, body) => {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
};

createServer((request, response) => {
  const path = request.url.split("?")[0];
  if (path === "/health") return json(response, 200, { ok: true });
  if (!request.headers["x-mlbbdex-signature"]) return json(response, 401, {});
  if (path === "/internal/stats") {
    return json(response, 200, {
      shards: [
        { id: 0, status: 0, ping: 42, guilds: 30, memoryMb: 180, uptimeSec: 93_784 },
        { id: 1, status: 2, ping: -1, guilds: 12, memoryMb: 150, uptimeSec: 93_000 },
      ],
      guildCount: 42,
      uptimeSec: 93_784,
      memoryMb: 330,
      version: "9.9.9",
      node: "v22.0.0",
      totalShards: 2,
    });
  }
  if (/^\/internal\/guilds\/\d+\/channels$/.test(path)) {
    return json(response, 200, { channels: [{ id: "300000000000000001", name: "patch-notes", type: "text" }], roles: [] });
  }
  return json(response, 404, {});
}).listen(Number(process.env.BOT_PORT), "127.0.0.1");

createServer((request, response) => {
  // A token in an address would end up in access logs: the site must never do that.
  if (request.method !== "POST" || request.url.includes("token")) return json(response, 400, {});
  let body = "";
  request.on("data", (part) => (body += part));
  request.on("end", () => json(response, 200, matomoAnswer(body, { token: process.env.MATOMO_TOKEN, sites: ["13", "16"] })));
}).listen(Number(process.env.MATOMO_PORT), "127.0.0.1");
