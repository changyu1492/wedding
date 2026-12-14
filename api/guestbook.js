// 축하의 정원(방명록) API — Vercel Functions + Upstash Redis
// GET    /api/guestbook          → 목록 (최신순)
// POST   /api/guestbook          → {name, msg, fl(꽃 종류|색)} 저장
// DELETE /api/guestbook?id=...   → 관리자 삭제 (헤더 x-admin-key)
import { isAdmin, json, clean, newId, store } from "./_lib.js";

const db = store("guestbook");
const FT = ["tulip", "daisy", "cosmos", "pansy", "bell", "heart"];
const FC = ["pink", "lilac", "sky", "butter", "cream", "peach"];

export async function GET() {
  return json(await db.list(500));
}

export async function POST(req) {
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
  await db.set(id, item);
  return json(item, 201);
}

export async function DELETE(req) {
  if (!isAdmin(req)) return json({ error: "삭제 권한이 없어요" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "id가 필요해요" }, 400);
  await db.del(id);
  return json({ ok: true });
}
