import { Printer } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { SHOWROOM_PIN } from '@/config/businessFacts';
import Button from '@/components/ui/Button';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { useLocale } from '@/context/LocaleContext';
import { breadcrumbList } from '@/lib/schemaHelpers';

const SECTIONS = [
  {
    title: 'SECTION 1 – WARRANTY / সেকশন ১ – ওয়ারেন্টি',
    clauses: [
      ['Warranty on the motor, controller, and battery is provided by the manufacturer and is governed by the manufacturer’s terms. Biswajit Power Hub is not the warrantor. This does not affect any rights the customer has under applicable law.', 'মোটর, কন্ট্রোলার এবং ব্যাটারির ওয়ারেন্টি প্রস্তুতকারক দেন এবং তা প্রস্তুতকারকের শর্তাবলী অনুযায়ী চলে। বিশ্বজিৎ পাওয়ার হাব ওয়ারেন্টার নয়। প্রযোজ্য আইন অনুযায়ী গ্রাহকের যে অধিকার আছে, তা এই শর্তে ক্ষুণ্ণ হয় না।'],
      ['The original invoice should be kept safe, as it is required for any warranty claim.', 'মূল ইনভয়েস সংরক্ষণ করা উচিত, কারণ যেকোনো ওয়ারেন্টি দাবির জন্য এটি আবশ্যক।'],
      ['Warranty claims are processed through the manufacturer / authorised service centre; Biswajit Power Hub is happy to assist and guide through this process.', 'ওয়ারেন্টি দাবি প্রস্তুতকারক / অনুমোদিত সার্ভিস সেন্টারের মাধ্যমে নিষ্পত্তি করা হয়; বিশ্বজিৎ পাওয়ার হাব এই প্রক্রিয়ায় সহায়তা এবং নির্দেশনা দিতে প্রস্তুত।'],
      ['Warranty does not extend to issues arising from misuse, improper handling, accidents, unauthorised tampering, or repairs done outside authorised service points.', 'অপব্যবহার, অসাবধান পরিচালনা, দুর্ঘটনা, অনুমোদন ছাড়া হস্তক্ষেপ, অথবা অনুমোদিত সার্ভিস সেন্টারের বাইরে করা মেরামতের ফলে সৃষ্ট সমস্যার ক্ষেত্রে ওয়ারেন্টি প্রযোজ্য নয়।'],
      ['Burn, fire, water or moisture damage, and battery problems caused by overcharging, are not covered under the manufacturer’s warranty.', 'পোড়া, আগুন, জল বা আর্দ্রতার ক্ষতি, এবং অতিরিক্ত চার্জের কারণে ব্যাটারির সমস্যা প্রস্তুতকারকের ওয়ারেন্টির আওতাভুক্ত নয়।'],
      ['Wear-and-tear parts (tyres, brakes, bulbs, fuses) are not covered, as is standard practice.', 'নিয়মিত ব্যবহারের ক্ষয়প্রবণ অংশ (টায়ার, ব্রেক, বাল্ব, ফিউজ) — যা সাধারণ নিয়ম — ওয়ারেন্টির আওতাভুক্ত নয়।'],
      ['A gradual reduction in battery range over time and usage is a normal characteristic of all EV batteries, not a defect.', 'সময়ের সাথে এবং ব্যবহারের ফলে ব্যাটারির রেঞ্জের ধীরে ধীরে হ্রাস সকল ইভি ব্যাটারির একটি স্বাভাবিক বৈশিষ্ট্য, এটি কোনো ত্রুটি নয়।'],
    ],
  },
  {
    title: 'SECTION 2 – FINANCE / LOAN / সেকশন ২ – ফিন্যান্স / ঋণ',
    clauses: [
      ['For vehicles purchased through finance, EMI, interest, and loan terms are governed by the finance company’s agreement.', 'ফিন্যান্সের মাধ্যমে কেনা যানবাহনের ক্ষেত্রে, ইএমআই, সুদ এবং ঋণের শর্তাবলী সম্পূর্ণভাবে অর্থায়নকারী কোম্পানির চুক্তি অনুযায়ী নিয়ন্ত্রিত হয়।'],
      ['Biswajit Power Hub is happy to assist with loan processing, but is not a party to the loan agreement itself.', 'বিশ্বজিৎ পাওয়ার হাব ঋণ প্রক্রিয়ায় সহায়তা করতে প্রস্তুত, তবে ঋণ চুক্তির পক্ষ নয়।'],
      ['Any loan-related matters are best resolved directly with the finance company.', 'ঋণ-সংক্রান্ত যেকোনো বিষয় সরাসরি অর্থায়নকারী কোম্পানির সাথে নিষ্পত্তি করা উচিত।'],
    ],
  },
  {
    title: 'SECTION 3 – GENERAL / সেকশন ৩ – সাধারণ',
    clauses: [
      ['We kindly request customers to inspect the vehicle at delivery and notify us immediately if anything requires correction.', 'গ্রাহকদের অনুরোধ করা হলো যে, ডেলিভারির সময় যানবাহন পরীক্ষা করুন এবং কোনো সংশোধনের প্রয়োজন হলে আমাদের তাৎক্ষণিকভাবে জানান।'],
      ['As a shop policy, goods once sold are not exchanged or refunded, except where applicable law requires or we agree in writing.', 'দোকানের নীতি অনুযায়ী একবার বিক্রিত পণ্য বিনিময় বা মূল্য ফেরত দেওয়া হয় না, যদি না প্রযোজ্য আইনে তা আবশ্যক হয় অথবা লিখিতভাবে সম্মত হওয়া যায়।'],
      ['These products are sold as low-speed electric scooters / batteries. Eligible units typically do not require RTO registration; if registration is required for a particular unit, that is the customer’s responsibility.', 'এই পণ্যগুলি লো-স্পিড ইলেকট্রিক স্কুটি / ব্যাটারি হিসেবে বিক্রি করা হয়। যোগ্য ইউনিটের ক্ষেত্রে সাধারণত আরটিও নিবন্ধন লাগে না; কোনো নির্দিষ্ট ইউনিটের জন্য নিবন্ধন আবশ্যক হলে সেই দায়িত্ব গ্রাহকের।'],
      ['Only written Terms & Conditions are binding; verbal information is informal guidance only.', 'শুধুমাত্র লিখিত শর্তাবলী বাধ্যতামূলক; মৌখিক তথ্য আনুষ্ঠানিক নয়, কেবল নির্দেশনা।'],
      ['These Terms may be updated from time to time. The latest version available at Biswajit Power Hub is valid and applies, including to this sale.', 'এই শর্তাবলী সময় সময় হালনাগাদ করা হতে পারে। বিশ্বজিৎ পাওয়ার হাবে প্রাপ্ত সর্বশেষ সংস্করণ বৈধ এবং এই বিক্রয়সহ প্রযোজ্য।'],
      ['Any dispute will be handled through the courts of Berhampore, Murshidabad, West Bengal, without affecting the customer’s right to approach the competent consumer commission.', 'যেকোনো বিরোধ পশ্চিমবঙ্গের মুর্শিদাবাদ জেলার বহরমপুর আদালতের অধিকারে নিষ্পত্তি করা হবে; গ্রাহকের উপযুক্ত ভোক্তা কমিশনে যাওয়ার অধিকার ক্ষুণ্ণ হবে না।'],
    ],
  },
];

export default function SalesTerms() {
  const { t } = useLocale();

  return (
    <>
      <SEO
        title="Sales Terms & Warranty | Biswajit Power Hub"
        description="Bilingual sale-specific terms for electric scooters and batteries purchased from Biswajit Power Hub, Berhampore."
        path="/sales-terms"
        jsonLd={breadcrumbList([
          { name: 'Home', path: '/' },
          { name: 'Sales Terms & Warranty', path: '/sales-terms' },
        ])}
        titleTemplate={false}
      />
      <article className="sales-terms-page mx-auto max-w-4xl px-4 py-6 text-[#252921] sm:px-6 sm:py-10 lg:px-8">
        <div className="sales-terms-actions mb-5 flex items-center justify-between gap-3">
          <Breadcrumbs items={[{ name: t('crumb.home'), to: '/' }, { name: t('salesTerms.title') }]} />
          <Button
            type="button"
            variant="outline"
            icon={Printer}
            className="shrink-0 border-[#cfd6c8] text-[#34422d]"
            onClick={() => window.print()}
          >
            {t('salesTerms.print')}
          </Button>
        </div>

        <header className="rounded-3xl bg-[#253122] p-5 text-white sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.19em] text-[#c9dda8]">Biswajit Power Hub</p>
          <p className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-4xl">Powering Every Ride</p>
          <p className="mt-1 text-sm text-white/75">E-Scooty | Battery</p>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/20 pt-4">
            <h1 className="font-display text-xl font-semibold text-white sm:text-2xl">{t('salesTerms.title')}</h1>
            <p className="text-xs font-medium text-white/75">T&amp;C v17 · Aug 2026</p>
          </div>
        </header>

        <section className="mt-5 grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e3e7df] sm:grid-cols-3 sm:p-5" aria-label="Sale details">
          {['Customer / গ্রাহক', 'Invoice / ইনভয়েস', 'Date / তারিখ'].map((label) => (
            <div key={label} className="min-w-0">
              <p className="text-xs font-semibold text-[#646b5d]">{label}</p>
              <div className="mt-3 h-7 border-b border-dotted border-[#8c9384]" />
            </div>
          ))}
        </section>

        <div className="mt-6 space-y-5">
          {SECTIONS.map((section) => (
            <section key={section.title} className="break-inside-avoid rounded-2xl bg-white p-4 ring-1 ring-[#e3e7df] sm:p-6">
              <h2 className="font-display text-base font-semibold leading-snug tracking-tight text-[#263122] sm:text-lg">{section.title}</h2>
              <ol className="mt-4 space-y-3">
                {section.clauses.map(([en, bn], index) => (
                  <li key={index} className="grid gap-1.5 border-b border-[#edf0e9] pb-3 last:border-0 last:pb-0 sm:grid-cols-2 sm:gap-5">
                    <p className="text-sm leading-relaxed text-[#42483e]">{en}</p>
                    <p lang="bn" className="text-sm leading-relaxed text-[#42483e]">{bn}</p>
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <section className="break-inside-avoid rounded-2xl bg-[#eff3e9] p-4 ring-1 ring-[#dce5d2] sm:p-6">
            <h2 className="font-display text-base font-semibold text-[#263122] sm:text-lg">ACKNOWLEDGMENT / স্বীকৃতি</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#42483e]">By signing below, the customer confirms having read and agreed to these Terms &amp; Conditions for this sale.</p>
            <p lang="bn" className="mt-1 text-sm leading-relaxed text-[#42483e]">নিচে স্বাক্ষর করার মাধ্যমে গ্রাহক নিশ্চিত করেন যে তিনি এই বিক্রয়ের শর্তাবলী পড়েছেন এবং মেনে নিয়েছেন।</p>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              <div className="border-t border-[#78816e] pt-2 text-xs leading-relaxed text-[#50584a]">Customer Signature / গ্রাহকের স্বাক্ষর</div>
              <div className="border-t border-[#78816e] pt-2 text-xs leading-relaxed text-[#50584a]">Date / তারিখ</div>
              <div className="border-t border-[#78816e] pt-2 text-xs leading-relaxed text-[#50584a] sm:col-span-2">For Biswajit Power Hub (Authorised Signatory) / বিশ্বজিৎ পাওয়ার হাব-এর পক্ষে (অনুমোদিত স্বাক্ষরকারী)</div>
            </div>
          </section>
        </div>

        <footer className="break-inside-avoid mt-6 rounded-2xl bg-[#253122] p-4 text-xs leading-relaxed text-white/85 sm:p-5">
          <p>Biswajit Power Hub | Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal {SHOWROOM_PIN} | +91 96355 05436 | T&amp;C v17 · Aug 2026</p>
        </footer>
      </article>
    </>
  );
}
