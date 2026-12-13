import { describe, it, expect } from "vitest";
import { imageType } from "./favicon";

const bytes = (hex: string) => Buffer.concat([Buffer.from(hex, "hex"), Buffer.alloc(12)]);

describe("imageType", () => {
  it("recognises the pictures a favicon can be", () => {
    expect(imageType(bytes("89504e470d0a1a0a"))).toBe("image/png");
    expect(imageType(bytes("ffd8ffe0"))).toBe("image/jpeg");
    expect(imageType(Buffer.from("GIF89a......"))).toBe("image/gif");
    expect(imageType(Buffer.from("RIFF0000WEBP"))).toBe("image/webp");
    expect(imageType(bytes("00000100"))).toBe("image/x-icon");
  });
  it("refuses SVG, HTML and anything too short", () => {
    expect(imageType(Buffer.from('<svg xmlns="x"><script/></svg>'))).toBeNull();
    expect(imageType(Buffer.from("<!doctype html>"))).toBeNull();
    expect(imageType(Buffer.from("GIF8"))).toBeNull();
  });
});
