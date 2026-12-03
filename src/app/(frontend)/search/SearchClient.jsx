"use client";

import Link from "next/link";
import Image from "next/image";

function ResultCard({ item }) {
  const contents = <><div className="relative h-[80px] w-[120px] shrink-0 overflow-hidden rounded-[8px] bg-gray-200">{item.image && <Image src={item.image} alt={item.title} fill className="object-cover" />}</div><div className="flex flex-1 flex-col"><div className="mb-2 flex items-center gap-2"><span className="rounded-full bg-[#FFF5EA] px-3 py-1 font-secondary text-[12px] font-bold text-[#804012]">{item.type}</span></div><h3 className="line-clamp-1 font-primary text-[20px] font-bold text-black transition-colors group-hover:text-[var(--primary-main)]">{item.title}</h3><p className="mt-2 line-clamp-2 font-secondary text-[16px] text-gray-600">{item.description}</p></div></>;
  const className = "group flex flex-col items-start gap-6 rounded-[16px] border border-gray-200 bg-white p-6 transition-all hover:border-[var(--primary-main)] hover:shadow-lg sm:flex-row sm:items-center";
  if (item.isExternal) return <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>{contents}</a>;
  return <Link href={item.href} className={className}>{contents}</Link>;
}

export default function SearchClient({ query, results }) {
  const hasQuery = Boolean(query);
  return <main className="flex min-h-[70vh] w-full flex-col items-center bg-white"><section className="flex w-full justify-center border-b border-gray-200 bg-gray-50 px-[var(--S24)] py-12 md:px-[var(--S40)] md:py-20"><div className="flex w-full max-w-7xl flex-col items-center gap-6 text-center"><h1 className="heading-h1 font-bold text-[var(--primary-main)]">Search Results</h1><p className="font-secondary text-[18px] text-gray-600">{hasQuery ? `Showing results for "${query}"` : "Enter a search term from the homepage."}</p></div></section><section className="flex w-full justify-center px-[var(--S24)] py-12 md:px-[var(--S40)]"><div className="flex w-full max-w-4xl flex-col gap-6">{results.length > 0 ? results.map((item) => <ResultCard key={item.id} item={item} />) : <div className="flex flex-col items-center justify-center gap-6 py-20 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400"><svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 0 7 7 0 0114 0z" /></svg></div><h3 className="font-primary text-[24px] font-bold text-black">{hasQuery ? "No results found" : "Start a search"}</h3><p className="max-w-[400px] font-secondary text-[16px] text-gray-500">{hasQuery ? `We couldn't find anything matching "${query}". Try checking for typos or using different keywords.` : "Use the search bar on the homepage to search Blogs, Articles, Case Studies, Daily Insights, and Knowledge Hub resources."}</p><Link href="/" className="mt-4 rounded-[8px] bg-[var(--accent-main)] px-8 py-3 font-secondary text-[16px] text-white transition-opacity hover:opacity-90">Return to Homepage</Link></div>}</div></section></main>;
}
