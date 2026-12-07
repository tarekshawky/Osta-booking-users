import { describe, expect, it } from "vitest";
import { ownMedia, readJson } from "./media";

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
