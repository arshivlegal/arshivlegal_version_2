"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserCircle, Calendar, Share2, CheckCircle2 } from "lucide-react";

export default function ArticleContentClient({ article, formattedDate, readTime, children }) {
  const [showCopied, setShowCopied] = useState(false);
  async function copyToClipboard(text) { await navigator.clipboard.writeText(text); setShowCopied(true); setTimeout(() => setShowCopied(false), 2000); }
  async function handleShare() {
    const shareUrl = `${window.location.origin}/articles/${article.slug || article.id}`;
    if (navigator.share) { try { await navigator.share({ title: article.title, text: article.excerpt || article.title, url: shareUrl }); return; } catch (error) { if (error?.name === "AbortError") return; } }
    try { await copyToClipboard(shareUrl); } catch { window.prompt("Copy this link:", shareUrl); }
  }
  return (
    <main className="min-h-screen w-full bg-background pb-s64"><article className="mx-auto max-w-5xl px-s16 pt-28 md:scroll-pt-64 md:px-s24"><Link href="/articles" className="caption mb-s24 inline-flex items-center gap-s8 font-medium text-secondary transition-colors hover:text-accent-main md:mb-s32"><ArrowLeft className="h-4 w-4" /> Back to Articles</Link><div className="mb-s16"><span className="caption font-bold uppercase tracking-[0.15em] text-accent-main md:text-[0.875rem]">{article.category}</span></div><h1 className="heading-h2 mb-s24 font-primary font-bold leading-tight text-primary-main">{article.title}</h1><p className="body-default mb-s32 max-w-3xl leading-relaxed text-secondary md:text-[1.125rem]">{article.excerpt}</p><div className="mb-s40 flex flex-col justify-between gap-4 border-b border-t border-secondary-main py-s16 sm:flex-row sm:items-center md:mb-s48"><div className="flex items-center gap-s16"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-light text-secondary md:h-12 md:w-12"><UserCircle className="h-6 w-6 md:h-8 md:w-8" /></div><div><p className="body-default font-semibold text-primary-main">{article.author}</p><div className="caption mt-0.5 flex items-center gap-s8 text-secondary"><Calendar className="h-3.5 w-3.5" /><span>{formattedDate}</span><span className="px-1">•</span><span>{readTime} min read</span></div></div></div><button type="button" onClick={handleShare} className="flex w-fit shrink-0 items-center gap-s8 rounded-full p-s8 text-secondary transition-colors hover:bg-secondary-light hover:text-accent-main" title="Share Article">{showCopied ? <span className="caption flex items-center gap-1 font-medium text-green-600"><CheckCircle2 className="h-5 w-5" /> Copied!</span> : <Share2 className="h-5 w-5" />}</button></div>{article.thumbnail && <div className="mb-s40 w-full overflow-hidden rounded-r16 shadow-sm md:mb-s48"><img src={article.thumbnail} alt={article.title} className="h-auto max-h-[450px] w-full object-cover" /></div>}{children}<aside className="mx-auto mt-s48 max-w-3xl rounded-r16 border border-secondary-main bg-secondary-light/50 p-s24 md:mt-s64 md:p-s32"><h3 className="mb-s8 font-primary text-[1.25rem] font-bold text-primary-main">About the Author</h3><p className="body-default text-secondary">{article.author} is an expert in {article.category} law. This article is provided for informational purposes and does not constitute formal legal advice.</p></aside></article></main>
  );
}
