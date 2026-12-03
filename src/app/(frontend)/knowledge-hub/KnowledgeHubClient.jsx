"use client";

import { useState } from "react";
import FAQSection from "@/components/FAQSection";
import FounderVision from "@/components/FounderVision";
import ResourceGrid from "@/components/ResourceGrid";
import SearchBar from "@/components/ui/SearchBar";
import CategoryFilters from "@/components/ui/CategoryFilters";
import PdfModal from "@/components/ui/PdfModal";

export default function KnowledgeHubClient({ initialData }) {
  const [activeTag, setActiveTag] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePdf, setActivePdf] = useState(null);
  const query = searchQuery.trim().toLocaleLowerCase("en-US");
  const filteredResources = initialData.filter((resource) => {
    const tags = Array.isArray(resource.tags) ? resource.tags : [];
    return (activeTag === "All" || tags.includes(activeTag)) && (!query || resource.title.toLocaleLowerCase("en-US").includes(query) || resource.description.toLocaleLowerCase("en-US").includes(query) || tags.some((tag) => tag.toLocaleLowerCase("en-US").includes(query)));
  });
  const resourcesWithModal = filteredResources.map((item) => ({ ...item, onOpenPdf: setActivePdf }));
  return <main className="flex w-full flex-col items-center bg-white"><section className="flex w-full justify-center px-[var(--S24)] py-16 md:px-[var(--S40)] md:py-[120px]"><div className="flex w-full max-w-7xl items-center justify-between"><div className="flex w-full max-w-[769px] flex-col items-start gap-[40px]"><h1 className="heading-h1 font-bold text-[var(--primary-main)]">Knowledge Hub</h1><SearchBar placeholder="Search study materials, notes, or PDFs..." searchQuery={searchQuery} onSearchChange={setSearchQuery} suggestions={searchQuery ? filteredResources : []} baseRoute="/knowledge-hub" /></div></div></section><section id="results-section" className="flex w-full justify-center px-[var(--S24)] pb-16 md:px-[var(--S40)] md:pb-[120px]"><div className="flex w-full max-w-7xl flex-col items-start gap-[50px] md:gap-[80px]"><div className="w-full"><CategoryFilters activeCategory={activeTag} onCategoryChange={setActiveTag} /></div><div className="w-full">{resourcesWithModal.length > 0 ? <ResourceGrid items={resourcesWithModal} layout="grid" /> : <div className="flex flex-col items-start gap-4"><p className="font-secondary text-[18px] text-gray-500">No resources found.</p><button type="button" onClick={() => { setActiveTag("All"); setSearchQuery(""); }} className="font-secondary text-[var(--accent-main)] underline underline-offset-4">Clear all filters</button></div>}</div></div></section><PdfModal isOpen={Boolean(activePdf)} onClose={() => setActivePdf(null)} material={activePdf} /><FounderVision /><FAQSection /></main>;
}
