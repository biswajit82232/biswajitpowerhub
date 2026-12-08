import { motion } from 'framer-motion';
import { SITE_FAQS } from '@/data/seoContent';
import { riseProps } from '@/lib/motion';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { HomeSketchLine } from './HomeSketch';

export function DealerFaq({ faqs, title, showSketch = false }) {
  const { site } = useSite();
  const { locale, t } = useLocale();
  const list = faqs?.length ? faqs : (site.faqs?.length ? site.faqs : SITE_FAQS);
  const heading = title || t('home.faq');
  const bn = locale === 'bn';

  return (
    <section className="bg-white py-10 sm:py-14" aria-labelledby="dealer-faq-heading">
      <div className="container-px">
        <motion.h2 id="dealer-faq-heading" className="dealer-section-title" {...riseProps()}>
          {heading}
        </motion.h2>
        {showSketch && <HomeSketchLine />}
        <div className="mx-auto mt-8 max-w-3xl space-y-2">
          {list.map((f, index) => (
            <motion.div key={f.question} {...riseProps(Math.min(index, 6) * 0.05)}>
            <details
              key={f.question}
              className="group border-b border-line"
            >
              <summary className="cursor-pointer list-none px-4 py-3.5 text-sm font-normal text-ink marker:content-none sm:px-5 sm:text-base [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-3">
                  {bn && f.bnQuestion ? f.bnQuestion : f.question}
                  <span className="text-ink transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="border-t border-line px-4 py-3 text-sm leading-relaxed text-body sm:px-5">
                {bn && f.bnAnswer ? f.bnAnswer : f.answer}
              </p>
            </details>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
