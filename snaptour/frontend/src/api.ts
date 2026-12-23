export async function api(path: string, body?: object, method = body ? "POST" : "GET") {
  const t = localStorage.getItem("token");
  const r = await fetch("/api" + path, { method, body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) } });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/auth/phone/verify-otp") {
    window.dispatchEvent(new Event("auth-expired"));
  }
  if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Check your input and try again");
  return d;
}
