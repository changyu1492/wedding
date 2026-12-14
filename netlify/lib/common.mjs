// 관리 비밀번호 확인 — Netlify 환경변수 ADMIN_KEY 값, 또는 청첩장 기본 관리 비밀번호(해시로만 보관)
import { createHash, timingSafeEqual } from "node:crypto";

const DEFAULT_HASH = "1541ad639a08835e3831a5cbc13bec877656f9a2c02b5a8735d6a47b163619cb";
const sha = (s) => createHash("sha256").update(String(s)).digest();

export const isAdmin = (req) => {
  const got = (req.headers.get("x-admin-key") || "").trim();
  if (!got) return false;
  const h = sha(got);
  const env = Netlify.env.get("ADMIN_KEY");
  if (env && timingSafeEqual(h, sha(env.trim()))) return true;
  return timingSafeEqual(h, Buffer.from(DEFAULT_HASH, "hex"));
};

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// 제어문자 제거(줄바꿈은 keepNewline 일 때만 유지), 앞뒤 공백 제거, 길이 제한
export const clean = (v, max, keepNewline = false) =>
  String(v ?? "")
    .replace(keepNewline ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
