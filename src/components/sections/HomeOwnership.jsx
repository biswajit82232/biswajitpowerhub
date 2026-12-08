import { HomeSketchLine } from './HomeSketch';
import { ArrowUpRight, Landmark, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';

export function HomeOwnership() {
  const { locale } = useLocale();
  const bn = locale === 'bn';
  return (
    <section className="ownership-section" aria-label={bn ? 'অর্থায়ন ও সার্ভিস' : 'Finance and ownership support'}>
      <div className="container-px">
        <div className="ownership-heading">
          <p className="eyebrow">{bn ? 'সহজ মালিকানা' : 'A considered ownership journey'}</p>
          <h2 className="dealer-section-title mt-2">{bn ? 'আপনার রাইডের প্রতিটি ধাপে পাশে' : 'Support at every step of the ride'}</h2>
          <HomeSketchLine />
        </div>
        <div className="ownership-grid">
          <Link to="/finance" className="ownership-panel ownership-panel-finance">
            <span className="ownership-icon"><Landmark size={22} aria-hidden="true" /></span>
            <span className="ownership-panel-overline">{bn ? 'ফাইন্যান্স' : 'Finance, made clear'}</span>
            <span className="ownership-panel-title">{bn ? 'সঠিক পরিকল্পনা, স্বচ্ছ EMI' : 'A payment plan that feels clear'}</span>
            <span className="ownership-panel-copy">{bn ? 'আপনার পছন্দের ব্যাটারি প্যাক অনুযায়ী মূল্য ও EMI দেখুন।' : 'See a transparent estimate for the model and battery pack you choose.'}</span>
            <span className="ownership-panel-link">{bn ? 'ফাইন্যান্স দেখুন' : 'Explore finance'} <ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
          <Link to="/service" className="ownership-panel ownership-panel-service">
            <span className="ownership-icon"><Wrench size={22} aria-hidden="true" /></span>
            <span className="ownership-panel-overline">{bn ? 'সার্ভিস ও কেয়ার' : 'Service & care'}</span>
            <span className="ownership-panel-title">{bn ? 'শোরুমের পরেও পাশে' : 'Care that carries on'}</span>
            <span className="ownership-panel-copy">{bn ? 'সার্ভিস, ব্যাটারি ওয়ারেন্টি এবং যত্নের জন্য আমাদের সাথে যোগাযোগ করুন।' : 'Talk to our team about service, battery warranty and the next steps.'}</span>
            <span className="ownership-panel-link">{bn ? 'সার্ভিস বুক করুন' : 'Visit service'} <ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        </div>
      </div>
    </section>
  );
}
