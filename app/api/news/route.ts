import { spawn } from "node:child_process";
import { NextRequest } from "next/server";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
function run(input?: string) {
  return new Promise<Response>((resolve) => {
    const task = spawn(
      "python3",
      ["server/collect.py", input ? "action" : "snapshot"],
      { timeout: 90000 },
    );
    let data = "";
    task.stdout.setEncoding("utf8").on("data", (x) => (data += x));
    const fail = () =>
      resolve(
        Response.json(
          { error: "采集服务不可用，请检查后台日志" },
          { status: 503 },
        ),
      );
    task.on("error", fail);
    task.on("close", (code) =>
      code
        ? fail()
        : resolve(
            new Response(data, {
              headers: {
                "content-type": "application/json",
                "cache-control": "no-store",
              },
            }),
          ),
    );
    task.stdin.end(input);
  });
}
export function GET() {
  return run();
}
export async function POST(r: NextRequest) {
  const origin = r.headers.get("origin");
  if (
    !origin ||
    !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
    new URL(origin).host !== r.headers.get("host") ||
    r.headers.get("x-worldview") !== "local"
  )
    return new Response(null, { status: 403 });
  const body = await r.text();
  return body.length < 512 ? run(body) : new Response(null, { status: 413 });
}
