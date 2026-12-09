export const EV_MISSION_PATH = '/switch-to-ev';

export function evMissionLinks(locale) {
  return locale === 'bn'
    ? { link: 'ইভিতে বদলের উদ্যোগ', homeLine: 'রোজের যাত্রা ইলেকট্রিক হলে কেমন হয়?', homeText: 'একটি যাত্রা দিয়ে শুরু করুন। বদলালে কী হয় দেখুন।' }
    : { link: 'Switch to EV mission', homeLine: 'Could your everyday trip go electric?', homeText: 'Start with one trip. See what changes when you switch.' };
}
