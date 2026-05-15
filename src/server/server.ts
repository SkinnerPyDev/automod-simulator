import type { IncomingMessage, ServerResponse } from "node:http";
import { context, reddit } from "@devvit/web/server";
import type { UiResponse, TriggerResponse } from "@devvit/web/shared";
import { once } from "node:events";

export async function serverOnRequest(
  req: IncomingMessage,
  rsp: ServerResponse,
): Promise<void> {
  try {
    await onRequest(req, rsp);
  } catch (err) {
    const msg = `server error; ${err instanceof Error ? err.stack : err}`;
    console.error(msg);
    writeJSON(500, { error: msg, status: 500 }, rsp);
  }
}

async function onRequest(
  req: IncomingMessage,
  rsp: ServerResponse,
): Promise<void> {
  const url = req.url;

  if (!url || url === "/") {
    writeJSON(404, { error: "not found", status: 404 }, rsp);
    return;
  }

  switch (url) {
    case "/api/new-post":
      writeJSON(200, await onMenuNewPost(), rsp);
      break;
    case "/api/install":
      writeJSON(200, await onAppInstall(), rsp);
      break;
    default:
      writeJSON(404, { error: "not found", status: 404 }, rsp);
  }
}

async function onMenuNewPost(): Promise<UiResponse> {
  const post = await reddit.submitCustomPost({
    title: "AutoMod Playground",
  });
  return {
    showToast: { text: "AutoMod Playground created!", appearance: "success" },
    navigateTo: post.url,
  };
}

async function onAppInstall(): Promise<TriggerResponse> {
  await reddit.submitCustomPost({
    title: "AutoMod Playground",
  });
  return {};
}

function writeJSON(
  status: number,
  json: Record<string, unknown>,
  rsp: ServerResponse,
): void {
  const body = JSON.stringify(json);
  const len = Buffer.byteLength(body);
  rsp.writeHead(status, {
    "Content-Length": len,
    "Content-Type": "application/json",
  });
  rsp.end(body);
}

async function readJSON<T>(req: IncomingMessage): Promise<T> {
  const chunks: Uint8Array[] = [];
  req.on("data", (chunk) => chunks.push(chunk));
  await once(req, "end");
  return JSON.parse(`${Buffer.concat(chunks)}`);
}