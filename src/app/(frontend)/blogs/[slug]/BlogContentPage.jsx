"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, ArrowLeft, Share2 } from "lucide-react";
import Image from "next/image";

export default function BlogContentPage({ blog, formattedDate, children }) {
  const [showCopied, setShowCopied] = useState(false);

  async function copyToClipboard(text) {
    await navigator.clipboard.writeText(text);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/blogs/${blog.slug || blog.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: blog.title, text: blog.description || blog.title, url: shareUrl });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    try {
      await copyToClipboard(shareUrl);
    } catch {
      // Some older or insecure browser contexts deny clipboard access.
      window.prompt("Copy this link:", shareUrl);
    }
  }

  return (
    <main className="mt-18 min-h-screen w-full bg-background pb-24">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-s32 sm:px-6 md:px-12 lg:px-0">
        <Link href="/blogs" className="group inline-flex items-center gap-2 text-accent-main transition-colors hover:text-accent-dark hover:underline">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Blogs
        </Link>
        <h1 className="hero-h1 break-words text-primary-main">{blog.title}</h1>
        {blog.description && (
          <div className="my-s8 rounded-r8 border-l-4 border-accent-main bg-secondary-main/30 p-s16 sm:p-s20 md:p-s24">
            <p className="text-sm leading-relaxed text-secondary sm:text-base">{blog.description}</p>
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
          {blog.category && (
            <div className="body-default px-s12 py-s6 text-sm text-main sm:px-s16 sm:py-s8 sm:text-base">
              <span className="font-semibold text-accent-main">Category: </span>{blog.category}
            </div>
          )}
          <div className="flex items-center gap-s16 text-sm sm:gap-s24 sm:text-base">
            <div className="flex items-center gap-s6"><Calendar className="h-4 w-4" /><span>{formattedDate}</span></div>
            <button type="button" onClick={handleShare} className="flex items-center gap-s8 text-accent-main transition-all hover:scale-105 hover:text-accent-dark active:scale-95">
              <Share2 className="h-4 w-4" />
              <span className="body-small">{showCopied ? "Copied!" : "Share"}</span>
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto h-px max-w-5xl rounded-full bg-accent-main/40" />
      <div className="mx-auto max-w-5xl px-4 py-s24 sm:px-6 md:px-12 lg:px-0">
        {blog.thumbnail && (
          <Image src={blog.thumbnail} alt={blog.title} width={1200} height={800} priority className="mb-12 aspect-video w-full rounded-xl object-cover shadow-xl" />
        )}
        {children}
        <div className="mx-auto mt-20 max-w-5xl">
          <div className="h-px rounded-full bg-accent-main/40" />
          <div className="mx-auto max-w-xl py-s24 text-center">
            <p className="body-small mt-6 text-sm leading-relaxed text-secondary sm:text-base">
              Understanding develops through shared ideas. This content aims to simplify without losing depth. Learning is always a work in progress.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
