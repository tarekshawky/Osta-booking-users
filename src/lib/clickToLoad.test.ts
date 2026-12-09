import { describe, expect, it } from "vitest";
import { youtubeIdOf } from "@/components/ClickToLoad";
import { buildRobotsTxt } from "./technicalFiles";

describe("embedded video", () => {
  it("finds the YouTube id of the embed address, and nothing else", () => {
    expect(youtubeIdOf("https://www.youtube-nocookie.com/embed/odw5m2MSQac")).toBe("odw5m2MSQac");
    expect(youtubeIdOf("https://www.youtube-nocookie.com/embed/odw5m2MSQac?rel=0")).toBe("odw5m2MSQac");
    expect(youtubeIdOf("https://player.vimeo.com/video/123456")).toBeNull();
    expect(youtubeIdOf("https://evil.test/https://www.youtube-nocookie.com/embed/odw5m2MSQac")).toBeNull();
  });
});

describe("robots.txt", () => {
  it("keeps crawlers away from the booking form with a query, not from /book itself", () => {
    const txt = buildRobotsTxt({ allowIndexing: true, aiPolicy: "allow-all" as never, extra: "", sitemapUrl: "https://www.ostaservices.com/sitemap.xml" });
    expect(txt).toContain("Disallow: /book?\n");
    expect(txt).toContain("Disallow: /ar/book?\n");
    expect(txt).toContain("Disallow: /ar/dashboard\n");
    expect(txt).not.toMatch(/Disallow: \/book\s*$/m);
  });
});
