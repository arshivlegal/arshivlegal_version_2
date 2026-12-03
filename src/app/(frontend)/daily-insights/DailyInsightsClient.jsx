"use client";

import { useState } from "react";
import FAQSection from "@/components/FAQSection";
import FounderVision from "@/components/FounderVision";
import VideoGrid from "@/components/VideoGrid";
import SearchBar from "@/components/ui/SearchBar";

export default function DailyInsightsClient({ initialData }) {
  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.trim().toLocaleLowerCase("en-US");
  const filteredInsights = initialData.filter((item) => !query || item.title.toLocaleLowerCase("en-US").includes(query) || item.description.toLocaleLowerCase("en-US").includes(query) || (Array.isArray(item.tags) && item.tags.some((tag) => tag.toLocaleLowerCase("en-US").includes(query))));
  return <main className="flex w-full flex-col items-center bg-white"><section className="flex w-full justify-center px-[var(--S24)] py-16 md:px-[var(--S40)] md:py-[120px]"><div className="flex w-full max-w-7xl items-center justify-between"><div className="flex w-full max-w-[769px] flex-col items-start gap-[40px]"><h1 className="heading-h1 font-bold text-[var(--primary-main)]">Daily Insights</h1><SearchBar placeholder="Search daily insights related to IPR." searchQuery={searchQuery} onSearchChange={setSearchQuery} suggestions={searchQuery ? filteredInsights : []} /></div></div></section><section id="results-section" className="flex w-full justify-center px-[var(--S24)] pb-16 md:px-[var(--S40)] md:pb-[120px]"><div className="flex w-full max-w-7xl flex-col items-start">{filteredInsights.length > 0 ? <VideoGrid items={filteredInsights} columns={3} /> : <div className="flex flex-col items-start gap-4"><p className="font-secondary text-[18px] text-gray-500">No insights found for "{searchQuery}".</p><button type="button" onClick={() => setSearchQuery("")} className="font-secondary text-[var(--accent-main)] underline underline-offset-4">Clear search</button></div>}</div></section><FounderVision /><FAQSection /></main>;
}
