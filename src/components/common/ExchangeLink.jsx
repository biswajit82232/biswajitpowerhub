import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { EXCHANGE_PATH, exchangeCopy } from '@/data/exchangePage';

export function ExchangeLink() {
  const { locale } = useLocale();
  return (
    <Link to={EXCHANGE_PATH} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-bold leading-snug text-teal-950 hover:bg-teal-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800">
      {exchangeCopy(locale).label}<ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}
