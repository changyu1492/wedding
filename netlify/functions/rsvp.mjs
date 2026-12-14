// 참석 여부 API — Netlify Functions + Netlify Blobs
// POST   /api/rsvp          → {name, side, attend, cnt, meal, msg} 저장 (누구나)
// GET    /api/rsvp          → 관리자: 응답 목록 (헤더 x-admin-key)
// DELETE /api/rsvp?id=...   → 관리자: 응답 삭제
import { getStore } from "@netlify/blobs";
import { isAdmin, json, clean, newId } from "../lib/common.mjs";

export default async (req) => {
  const store = getStore({ name: "rsvp", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }
    const name = clean(b.name, 30);
    if (!name) return json({ error: "성함을 적어 주세요" }, 400);
    if (b.trap) return json({ ok: true }); // 스팸 봇 함정 칸: 저장하지 않음
    const attend = b.attend === "불참" ? "불참" : "참석";
    const id = newId();
    await store.setJSON(id, {
      id,
      name,
      side: b.side === "신부측" ? "신부측" : "신랑측",
      attend,
      cnt: attend === "참석" ? Math.min(20, Math.max(1, parseInt(b.cnt, 10) || 1)) : 0,
      meal: attend === "참석" ? (b.meal === "식사 안 함" ? "식사 안 함" : "식사함") : "",
      msg: clean(b.msg, 200),
      t: Number(id.split("-")[0]),
    });
    return json({ ok: true }, 201);
  }

  if (!isAdmin(req)) return json({ error: "관리 비밀번호가 맞지 않아요" }, 401);

  if (req.method === "GET") {
    const { blobs } = await store.list();
    const keys = blobs.map((x) => x.key).sort().reverse();
    const items = (await Promise.all(keys.map((k) => store.get(k, { type: "json" })))).filter(Boolean);
    return json(items);
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "id가 필요해요" }, 400);
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "지원하지 않는 요청이에요" }, 405);
};

export const config = { path: "/api/rsvp" };
