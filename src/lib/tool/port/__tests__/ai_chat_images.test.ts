import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHAT_IMG_DEFAULT_TEXT, CHAT_IMG_MAX_BYTES, capChatImages, chatUserParts, patchAiChatImagePage, sanitizeChatImages,
} from '../ai_chat_images';

const png = 'data:image/png;base64,iVBORw0KGgo=';
const turn = (n: number) => ({ role: 'user' as const, content: 'q', images: Array.from({ length: n }, () => png) });

describe('Sohee chat images', () => {
  it('accepts pasted PNG/JPG/WEBP/GIF data URLs', () => {
    expect(sanitizeChatImages([png, 'data:image/jpeg;base64,/9j/4AAQ'])).toEqual({ images: [png, 'data:image/jpeg;base64,/9j/4AAQ'] });
    expect(sanitizeChatImages(undefined)).toEqual({ images: [] });
  });

  it('rejects anything that is not an inline image', () => {
    expect(sanitizeChatImages(['https://example.com/a.png']).error).toBeTruthy();
    expect(sanitizeChatImages(['data:image/svg+xml;base64,PHN2Zz4=']).error).toBeTruthy();
    expect(sanitizeChatImages(['data:text/html;base64,PGI+']).error).toBeTruthy();
    expect(sanitizeChatImages([png + '!!']).error).toBeTruthy();
    expect(sanitizeChatImages('x').error).toBeTruthy();
  });

  it('limits a message to four images of at most 3 MB each', () => {
    expect(sanitizeChatImages([png, png, png, png]).images).toHaveLength(4);
    expect(sanitizeChatImages([png, png, png, png, png]).error).toBeTruthy();
    const big = 'data:image/png;base64,' + 'A'.repeat(Math.ceil((CHAT_IMG_MAX_BYTES + 3) / 3) * 4);
    expect(sanitizeChatImages([big]).error).toMatch(/quá lớn/);
  });

  it('keeps only the newest images of a conversation within the request limit', () => {
    const out = capChatImages([turn(4), turn(3), turn(2)], 6);
    expect(out.map((t) => t.images.length)).toEqual([0, 3, 2]);
  });

  it('asks the model to read an image sent without text', () => {
    expect(chatUserParts('  ', [png])).toEqual([
      { type: 'text', text: CHAT_IMG_DEFAULT_TEXT },
      { type: 'image_url', image_url: { url: png } },
    ]);
    expect(chatUserParts('NOTAM này nói gì', [png])[0]).toEqual({ type: 'text', text: 'NOTAM này nói gì' });
  });

  it('patches the page so an image-only message is sent with its images', () => {
    const page = patchAiChatImagePage(readFileSync('src/tool/page.html', 'utf8'));
    expect(page).toContain('if(!text && !imgs.length) return;');
    expect(page).toContain('{role: "user", content: text, images: imgs}');
    expect(page).toContain('window.__aiImgPaint(imgs)');
  });
});
