import { createServer, type Server, type ServerResponse } from "node:http";
import { parseQuery, pngFileName } from "../engine/index.ts";
import { renderPng } from "./render-png.ts";

/** @param page The HTML of the interface. */
export function createFonsServer(page: string): Server {
  let isRendering = false;

  async function answerRender(query: string, response: ServerResponse) {
    const options = parseQuery(query);
    if (!options) return sendText(response, 400, "Invalid parameters");
    if (isRendering) {
      const message = "The server is busy. Try again in a few seconds.";
      return sendText(response, 429, message);
    }
    const disconnect = new AbortController();
    response.on("close", () => disconnect.abort());
    isRendering = true;
    try {
      const png = await renderPng(options, disconnect.signal);
      sendPng(response, png, pngFileName(options));
    } catch (error) {
      if (disconnect.signal.aborted) return;
      console.error(error);
      sendText(response, 500, "Render failed");
    } finally {
      isRendering = false;
    }
  }

  return createServer((request, response) => {
    if (request.method !== "GET") return sendText(response, 405, "GET only");
    const url = URL.parse(request.url ?? "", "http://localhost");
    if (!url) return sendText(response, 400, "Bad URL");
    if (url.pathname === "/") return sendPage(response, page);
    if (url.pathname === "/render") return answerRender(url.search, response);
    return sendText(response, 404, "Not found");
  });
}

function sendText(response: ServerResponse, status: number, text: string) {
  response.writeHead(status, { "Content-Type": "text/plain;charset=utf-8" });
  response.end(text);
}

function sendPage(response: ServerResponse, page: string) {
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(page);
}

function sendPng(response: ServerResponse, png: Buffer, fileName: string) {
  response.writeHead(200, {
    "Content-Type": "image/png",
    "Content-Disposition": `attachment; filename="${fileName}"`,
  });
  response.end(png);
}
