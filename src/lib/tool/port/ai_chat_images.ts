// Sohee AI chat: ảnh người dùng dán/chọn. Module thuần (browser-safe) — máy chủ dùng để
// kiểm tra ảnh trước khi gửi sang model, tool-page dùng để vá aiSend trong page.html.

export const CHAT_IMG_MAX_PER_MESSAGE = 4;
/** Tổng số ảnh gửi sang model trong một lượt hỏi (ảnh mới nhất được giữ). */
export const CHAT_IMG_MAX_PER_REQUEST = 6;
/** Dung lượng tối đa mỗi ảnh sau khi trình duyệt đã thu nhỏ. */
export const CHAT_IMG_MAX_BYTES = 3 * 1024 * 1024;
export const CHAT_IMG_DEFAULT_TEXT = "Hãy đọc ảnh này và cho biết nội dung chính.";
export const CHAT_IMG_RULE =
  "Người dùng có gửi kèm ảnh (thường là ảnh chụp màn hình NOTAM, METAR/TAF, OFP, bảng số liệu hoặc lỗi). " +
  "Đọc kỹ chữ và số trong ảnh rồi trả lời theo câu hỏi; phần nào mờ hoặc bị che không đọc được thì nói rõ, không đoán.";

const DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/;

export type ChatImageCheck = { images: string[]; error?: string };

/** Chỉ nhận data URL ảnh png/jpeg/webp/gif hợp lệ, đúng giới hạn số lượng và dung lượng. */
export function sanitizeChatImages(raw: unknown): ChatImageCheck {
  if (raw == null) return { images: [] };
  if (!Array.isArray(raw)) return { images: [], error: "Ảnh gửi kèm không hợp lệ." };
  if (raw.length > CHAT_IMG_MAX_PER_MESSAGE) {
    return { images: [], error: `Mỗi tin nhắn chỉ gửi tối đa ${CHAT_IMG_MAX_PER_MESSAGE} ảnh.` };
  }
  const images: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return { images: [], error: "Ảnh gửi kèm không hợp lệ." };
    const m = DATA_URL.exec(item);
    if (!m) return { images: [], error: "Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF." };
    const b64 = m[2] ?? "";
    if (b64.length % 4 !== 0) return { images: [], error: "Ảnh gửi kèm bị hỏng." };
    const bytes = (b64.length / 4) * 3 - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);
    if (bytes <= 0) return { images: [], error: "Ảnh gửi kèm bị hỏng." };
    if (bytes > CHAT_IMG_MAX_BYTES) return { images: [], error: "Ảnh quá lớn (tối đa 3 MB mỗi ảnh)." };
    images.push(item);
  }
  return { images };
}

export type ChatTurn = { role: "user" | "assistant"; content: string; images: string[] };

/** Giữ ảnh của các lượt mới nhất trong giới hạn một lần gọi; lượt cũ hơn chỉ còn chữ. */
export function capChatImages(turns: ChatTurn[], max = CHAT_IMG_MAX_PER_REQUEST): ChatTurn[] {
  let left = max;
  const out = turns.map((t) => ({ ...t }));
  for (let i = out.length - 1; i >= 0; i--) {
    const t = out[i]!;
    if (!t.images.length) continue;
    if (t.images.length <= left) left -= t.images.length;
    else {
      t.images = [];
      left = 0;
    }
  }
  return out;
}

export type ChatPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export function chatUserParts(text: string, images: string[]): ChatPart[] {
  return [
    { type: "text", text: text.trim() || CHAT_IMG_DEFAULT_TEXT },
    ...images.map((url) => ({ type: "image_url" as const, image_url: { url } })),
  ];
}

/** Vá aiSend trong page.html: cho gửi tin chỉ có ảnh, hiện ảnh trong bong bóng và gửi kèm lịch sử. */
export function patchAiChatImagePage(html: string): string {
  const start = html.indexOf("async function aiSend(){");
  const end = html.indexOf("async function aiBoot(){", start);
  if (start < 0 || end < 0) throw new Error("ai chat image patch: aiSend not found");
  let fn = html.slice(start, end);
  const swap = (from: string, to: string) => {
    if (!fn.includes(from)) throw new Error("ai chat image patch: anchor missing: " + from);
    fn = fn.replace(from, () => to);
  };
  swap(
    "if(!text) return;",
    "if(window.__aiImgBusy && window.__aiImgBusy()) return;\n  const imgs = window.__aiImgTake ? window.__aiImgTake() : [];\n  if(!text && !imgs.length) return;",
  );
  swap(
    'aiPaintLine("user", text);',
    'if(text || !imgs.length) aiPaintLine("user", text);\n  if(imgs.length && window.__aiImgPaint) window.__aiImgPaint(imgs);',
  );
  swap(
    'aiHistory.push({role: "user", content: text});',
    'aiHistory.push(imgs.length ? {role: "user", content: text, images: imgs} : {role: "user", content: text});\n  if(window.__aiImgPrune) window.__aiImgPrune(aiHistory);',
  );
  return html.slice(0, start) + fn + html.slice(end);
}
