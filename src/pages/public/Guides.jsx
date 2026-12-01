import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { BLOG_POSTS } from '@/data/blogPosts';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { SITE_URL } from '@/config/site';
import { useLocale } from '@/context/LocaleContext';

export default function Guides() {
  const { t } = useLocale();
  const path = '/guides';
  const jsonLd = useMemo(
    () => [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'Guides', path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Electric Scooter Guides — Berhampore & Murshidabad',
        url: `${SITE_URL}${path}`,
        description:
          'Practical guides on no-licence rules, running cost, battery upgrades, EMI, and first-time buying for Murshidabad riders.',
        hasPart: BLOG_POSTS.map((p) => ({
          '@type': 'Article',
          headline: p.title,
          url: `${SITE_URL}${p.path}`,
          datePublished: p.datePublished,
        })),
      },
    ],
    [],
  );

  return (
    <>
      <SEO
        title="EV Guides for Berhampore & Murshidabad | Power Hub"
        description="Guides for Murshidabad EV buyers: no-licence rules, electric vs petrol cost, battery upgrades, EMI tips, and first-time buyer checklist."
        path={path}
        jsonLd={jsonLd}
        titleTemplate={false}
      />
      <DealerPageHero
        title={t('guides.h1')}
        subtitle={t('guides.sub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('page.guides') }]}
      />
      <div className="container-px py-10 sm:py-14">
        <ul className="mx-auto grid max-w-3xl gap-4">
          {BLOG_POSTS.map((post) => (
            <li key={post.slug}>
              <Link
                to={post.path}
                className="block rounded-[24px] bg-[#F6F7F4] p-5 transition hover:-translate-y-0.5 sm:p-6"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-500">
                  {post.category}
                </p>
                <h2 className="mt-2 font-display text-lg font-normal tracking-tight text-ink sm:text-xl">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-body">{post.description}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-600">
                  {t('guides.read')}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
