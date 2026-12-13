import { expect, it } from "vitest";
import { ADMIN_SESSION_COOKIE } from "@/lib/auth";
import { DELETE, POST } from "./route";

function submit(body: Record<string, string>) {
  return POST(new Request("https://example.org/api/admin/session", {
    method: "POST",
    body: new URLSearchParams(body),
  }));
}

it("clears the review session via the HTML form and returns to the same site", async () => {
  const response = await submit({ action: "logout" });
  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe("/admin/review");
  expect(response.cookies.get(ADMIN_SESSION_COOKIE)?.value).toBe("");
  expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
});

it("keeps the JSON logout endpoint", async () => {
  const response = await DELETE();
  expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  expect(await response.json()).toEqual({ ok: true });
});

it("distinguishes a failed login from logout", async () => {
  const response = await submit({ key: "" });
  expect(response.headers.get("location")).toBe("/admin/review?error=1");
  expect(response.headers.has("set-cookie")).toBe(false);
});
