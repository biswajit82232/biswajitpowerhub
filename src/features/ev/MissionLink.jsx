import { ArrowUpRight, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';
import { EV_MISSION_PATH, evMissionLinks } from '@/data/evMissionLinks';

export function MissionLink() {
  const { locale } = useLocale();
  const copy = evMissionLinks(locale);
  return (
    <aside className="container-px my-5 sm:my-8">
      <Link to={EV_MISSION_PATH} className="group flex min-h-14 items-center gap-3 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-sky-50 px-4 py-3 text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-teal-800"><Leaf size={20} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1"><strong className="block text-sm sm:text-base">{copy.homeLine}</strong><span className="block text-xs leading-snug text-teal-900 sm:text-sm">{copy.homeText}</span></span>
        <ArrowUpRight size={19} aria-hidden="true" className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
      </Link>
    </aside>
  );
}
