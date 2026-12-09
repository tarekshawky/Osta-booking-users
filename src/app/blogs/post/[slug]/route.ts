import { NextRequest, NextResponse } from "next/server";
import { LANG_HEADER, localizePath } from "@/lib/localePath";
import { api } from "@/lib/api";
import { oldPostTarget } from "@/lib/oldPost";

// An article of the old website (/blogs/post/<name>). If an article with the same name is published here, it is a permanent move to it,
// so bringing an old article back (under its old name) is enough for its old address to work. Otherwise it goes, temporarily, to the
// closest article we know of, or to the blog.
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { path, permanent } = await oldPostTarget(slug, async (name) => {
    try {
      await api.blogPost(encodeURIComponent(name));
      return true;
    } catch {
      return false;
    }
  });
  return NextResponse.redirect(new URL(request.headers.get(LANG_HEADER) === "ar" ? localizePath(path, "ar") : path, request.url), permanent ? 308 : 307);
}
