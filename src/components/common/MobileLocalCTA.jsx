import { Phone, MessageCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import { telUrl, whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { trackEvent, EVENT } from '@/lib/tracking';

/**
 * Mobile sticky bar — Call and WhatsApp.
 */
export function MobileLocalCTA() {
  const { site } = useSite();
  const { t } = useLocale();

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
      role="navigation"
      aria-label="Call or WhatsApp the showroom"
    >
      <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-2">
        <Button
          href={telUrl(undefined, site)}
          target="_self"
          variant="dealerPrimary"
          size="sm"
          icon={Phone}
          fullWidth
          className="min-h-12"
          onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'mobile_sticky' })}
        >
          {t('cta.call')}
        </Button>
        <Button
          href={whatsappUrl(undefined, site)}
          target="_blank"
          rel="noopener noreferrer"
          variant="whatsapp"
          size="sm"
          icon={MessageCircle}
          fullWidth
          className="min-h-12"
          onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'mobile_sticky' })}
        >
          {t('cta.whatsapp')}
        </Button>
      </div>
    </div>
  );
}
