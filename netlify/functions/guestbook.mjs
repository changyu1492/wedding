// 축하의 정원(방명록) API — Netlify Functions + Netlify Blobs
// GET    /api/guestbook          → 목록 (최신순)
// POST   /api/guestbook          → {name, msg, fl(꽃 종류|색)} 저장
// DELETE /api/guestbook?id=...   → 관리자 삭제 (헤더 x-admin-key)
import { getStore } from "@netlify/blobs";
import { isAdmin, json, clean, newId } from "../lib/common.mjs";

const FT = ["tulip", "daisy", "cosmos", "pansy", "bell", "heart"];
const FC = ["pink", "lilac", "sky", "butter", "cream", "peach"];

export default async (req) => {
  const store = getStore({ name: "guestbook", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "GET") {
    const { blobs } = await store.list();
    const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 500);
    const items = (await Promise.all(keys.map((k) => store.get(k, { type: "json" })))).filter(Boolean);
    return json(items);
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }
    const name = clean(body.name, 20);
    const msg = clean(body.msg, 300, true);
    if (!name || !msg) return json({ error: "이름과 축하 한마디를 적어 주세요" }, 400);
    const [ft, fc] = String(body.fl ?? "").split("|");
    const fl = FT.includes(ft) && FC.includes(fc) ? `${ft}|${fc}` : "";
    const id = newId();
    const item = { id, name, msg, img: "", fl, t: Number(id.split("-")[0]) };
    if (body.website) return json(item, 201); // 스팸 봇 함정 칸: 저장하지 않음
    await store.setJSON(id, item);
    return json(item, 201);
  }

  if (req.method === "DELETE") {
    if (!isAdmin(req)) return json({ error: "삭제 권한이 없어요" }, 401);
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "id가 필요해요" }, 400);
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "지원하지 않는 요청이에요" }, 405);
};

export const config = { path: "/api/guestbook" };
