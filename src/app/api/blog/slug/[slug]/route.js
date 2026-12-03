import { NextResponse } from "next/server";
import connectToDB from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import { getAdminSession } from "@/lib/requestSecurity";
import { sanitizeRichHtml } from "@/lib/richText";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, context) {
  try {
    const { slug } = await context.params;
    const isAdmin = Boolean(await getAdminSession(request));
    await connectToDB();
    const filter = isAdmin ? { slug } : { slug, isPublished: true };
    const blog = await Blog.findOne(filter)
      .select("title content thumbnail description category tags createdAt updatedAt isPublished duration slug")
      .lean();
    if (!blog) {
      return NextResponse.json({ success: false, message: "Blog not found" }, { status: 404 });
    }
    blog.content = sanitizeRichHtml(blog.content);
    return NextResponse.json({ success: true, data: blog }, { status: 200 });
  } catch (error) {
    console.error("Blog slug read failed", error);
    return NextResponse.json({ success: false, message: "Unable to fetch Blog" }, { status: 500 });
  }
}
