import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/ssr';
import { SAMPLE_HELP_ARTICLES, SAMPLE_HELP_CATEGORIES } from '@/src/data/help';

async function CategoryContent({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const { categorySlug } = await params;
  const category = SAMPLE_HELP_CATEGORIES.find((c) => c.slug === categorySlug);
  if (!category) notFound();

  const articles = SAMPLE_HELP_ARTICLES.filter((a) => a.categorySlug === category.slug);

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-10 space-y-8">
      <Link
        href="/support"
        className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px]"
      >
        <ArrowLeft weight="regular" className="w-4 h-4" />
        Back to Help Center
      </Link>

      <div>
        <h1 className="text-3xl font-bold text-[#1A1A1A]">{category.name}</h1>
        <p className="mt-2 text-sm sm:text-base text-[#6B7280]">{category.description}</p>
      </div>

      <div className="space-y-3">
        {articles.map((art) => (
          <Link
            key={art.slug}
            href={`/support/article/${art.slug}`}
            className="block rounded-[16px] border border-[#E5E7EB] p-5 hover:border-[#FFC83D] hover:shadow-sm transition-all"
          >
            <h2 className="text-lg font-bold text-[#1A1A1A]">{art.title}</h2>
            <p className="mt-1 text-sm text-[#6B7280]">{art.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function SupportCategoryPage({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12">Loading articles...</div>}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
