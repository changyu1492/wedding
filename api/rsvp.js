// 참석 여부 API — Vercel Functions + Upstash Redis
// POST   /api/rsvp          → {name, side, attend, cnt, meal, msg} 저장 (누구나)
// GET    /api/rsvp          → 관리자: 응답 목록 (헤더 x-admin-key)
// DELETE /api/rsvp?id=...   → 관리자: 응답 삭제
import { isAdmin, json, clean, newId, store } from "./_lib.js";

const db = store("rsvp");

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }
  const name = clean(b.name, 30);
  if (!name) return json({ error: "성함을 적어 주세요" }, 400);
  if (b.trap) return json({ ok: true }); // 스팸 봇 함정 칸: 저장하지 않음
  const attend = b.attend === "불참" ? "불참" : "참석";
  const id = newId();
  await db.set(id, {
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

export async function GET(req) {
  if (!isAdmin(req)) return json({ error: "관리 비밀번호가 맞지 않아요" }, 401);
  return json(await db.list());
}

export async function DELETE(req) {
  if (!isAdmin(req)) return json({ error: "관리 비밀번호가 맞지 않아요" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "id가 필요해요" }, 400);
  await db.del(id);
  return json({ ok: true });
}
