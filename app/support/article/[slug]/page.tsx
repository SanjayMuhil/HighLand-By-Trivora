import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/ssr';
import { SITE_CONFIG } from '@/src/config';
import { SAMPLE_HELP_ARTICLES, SAMPLE_HELP_CATEGORIES } from '@/src/data/help';

async function ArticleContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = SAMPLE_HELP_ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();

  const category = SAMPLE_HELP_CATEGORIES.find((c) => c.slug === article.categorySlug);
  const related = SAMPLE_HELP_ARTICLES.filter(
    (a) => a.categorySlug === article.categorySlug && a.slug !== article.slug
  ).slice(0, 4);

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center gap-2.5 text-sm">
        <Link
          href={`/support/${article.categorySlug}`}
          className="inline-flex items-center gap-1.5 text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px]"
        >
          <ArrowLeft weight="regular" className="w-4 h-4" />
          {category?.name || 'Help Center'}
        </Link>
        <span className="text-[#9CA3AF]">/</span>
        <span className="text-[#6B7280]">{article.title}</span>
      </div>

      <article className="space-y-4">
        <h1 className="text-3xl font-bold text-[#1A1A1A]">{article.title}</h1>
        <p className="text-base text-[#6B7280]">{article.summary}</p>
        <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-6 text-sm sm:text-base text-[#374151] leading-relaxed">
          {article.content}
        </div>
      </article>

      {related.length > 0 && (
        <div className="pt-6 border-t border-[#E5E7EB] space-y-3">
          <h2 className="text-lg font-bold text-[#1A1A1A]">Related articles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/support/article/${r.slug}`}
                className="rounded-[16px] border border-[#E5E7EB] p-4 hover:border-[#FFC83D]"
              >
                <p className="text-sm font-bold text-[#1A1A1A]">{r.title}</p>
                <p className="text-xs text-[#6B7280] mt-1">{r.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-[16px] bg-[#FFF8E1] border border-[#E6C79C] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-bold text-[#1A1A1A]">Still need assistance?</p>
          <p className="text-xs sm:text-sm text-[#374151]">
            Call {SITE_CONFIG.bookingsPhone} or message WhatsApp +{SITE_CONFIG.whatsapp}.
          </p>
        </div>
        <a
          href={SITE_CONFIG.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center justify-center shrink-0"
        >
          Message on WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function SupportArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-12">Loading article...</div>}>
      <ArticleContent params={params} />
    </Suspense>
  );
}
