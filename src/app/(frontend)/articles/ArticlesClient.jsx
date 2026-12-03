"use client";

import { useState } from "react";
import ArticleList from "@/components/ArticleList";
import FAQSection from "@/components/FAQSection";
import SearchBar from "@/components/ui/SearchBar";
import CategoryFilters from "@/components/ui/CategoryFilters";

export default function ArticlesClient({ initialData }) {
  const [activeTag, setActiveTag] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.trim().toLocaleLowerCase("en-US");
  const filteredArticles = initialData.filter((article) => {
    const tags = Array.isArray(article.tags) ? article.tags : [];
    return (activeTag === "All" || tags.includes(activeTag))
      && (!query || article.title.toLocaleLowerCase("en-US").includes(query) || article.description.toLocaleLowerCase("en-US").includes(query) || tags.some((tag) => tag.toLocaleLowerCase("en-US").includes(query)));
  });

  return (
    <main className="flex w-full flex-col items-center bg-white">
      <section className="flex w-full justify-center px-[var(--S24)] py-16 md:px-[var(--S40)] md:py-[120px]"><div className="flex w-full max-w-7xl items-center justify-between"><div className="flex w-full max-w-[769px] flex-col items-start gap-[40px]"><h1 className="heading-h1 font-bold text-[var(--primary-main)]">Articles</h1><SearchBar placeholder="Search articles related to IPR." searchQuery={searchQuery} onSearchChange={setSearchQuery} suggestions={searchQuery ? filteredArticles : []} /></div></div></section>
      <section id="results-section" className="flex w-full justify-center px-[var(--S24)] pb-16 md:px-[var(--S40)] md:pb-[120px]"><div className="flex w-full max-w-7xl flex-col items-start gap-[50px] md:gap-[100px]"><div className="w-full"><CategoryFilters activeCategory={activeTag} onCategoryChange={setActiveTag} /></div><div className="w-full">{filteredArticles.length > 0 ? <ArticleList items={filteredArticles} /> : <div className="flex flex-col items-start gap-4"><p className="font-secondary text-[18px] text-gray-500">No articles found {searchQuery ? `for "${searchQuery}"` : ""} {activeTag !== "All" ? `in ${activeTag}` : ""}.</p><button type="button" onClick={() => { setActiveTag("All"); setSearchQuery(""); }} className="font-secondary text-[var(--accent-main)] underline underline-offset-4">Clear all filters</button></div>}</div></div></section>
      <FAQSection />
    </main>
  );
}
