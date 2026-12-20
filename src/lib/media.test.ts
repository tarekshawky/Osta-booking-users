import { describe, expect, it } from "vitest";
import { ownMedia, readJson, shareImage, sameSitePicture } from "./media";

const OLD = "https://osta-invoices.vercel.app/api/media/";
const NEW = "https://osta-invoice.vercel.app/api/media/";

describe("picture addresses", () => {
  it("points every saved picture at the admin the website uses, also inside article text", () => {
    const body = JSON.stringify({ cover: `${OLD}abc?w=640`, html: `<img src="${OLD}def">` });
    const out = JSON.parse(ownMedia(body, NEW));
    expect(out.cover).toBe(`${NEW}abc?w=640`);
    expect(out.html).toBe(`<img src="${NEW}def">`);
  });

  it("leaves other addresses alone, including the old admin's other pages", () => {
    const body = "https://osta-invoices.vercel.app/api/blog-cover/x https://example.com/api/media/abc";
    expect(ownMedia(body, NEW)).toBe(body);
  });

  it("reads a response like res.json()", async () => {
    await expect(readJson(new Response(JSON.stringify({ data: { a: 1 } })))).resolves.toEqual({ data: { a: 1 } });
    await expect(readJson(new Response("<html>"))).rejects.toThrow();
  });
});

describe("share pictures", () => {
  const SITE = "https://www.ostaservices.com";
  it("gives a picture of the admin on this website's own address, keeping its size options", () => {
    expect(shareImage("https://osta-invoice.vercel.app/api/media/abc123", SITE)).toBe(`${SITE}/media/abc123`);
    expect(shareImage("https://osta-invoices.vercel.app/api/media/abc123?w=1200", SITE)).toBe(`${SITE}/media/abc123?w=1200`);
  });
  it("passes other web addresses on and drops everything else", () => {
    expect(shareImage("https://cdn.example.com/a.jpg", SITE)).toBe("https://cdn.example.com/a.jpg");
    expect(shareImage("/api/media/abc", SITE)).toBeUndefined();
    expect(shareImage("javascript:alert(1)", SITE)).toBeUndefined();
    expect(shareImage("", SITE)).toBeUndefined();
    expect(shareImage(undefined, SITE)).toBeUndefined();
  });
});

describe("sameSitePicture", () => {
  const own = "https://osta-invoices.com/api/media/";
  it("asks for the admin's pictures on this website's address and leaves others alone", () => {
    expect(sameSitePicture(`${own}abc123`, own)).toBe("/media/abc123");
    expect(sameSitePicture("https://example.com/api/media/abc123", own)).toBe("https://example.com/api/media/abc123");
    expect(sameSitePicture("/brand/mascot.png", own)).toBe("/brand/mascot.png");
  });
});
