const SLOT_MINUTES = new Map([['10:00 AM',600],['11:30 AM',690],['1:00 PM',780],['3:00 PM',900],['4:30 PM',990],['6:00 PM',1080]]);
const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function clock(now) {
  const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: [parts.year, parts.month, parts.day].join('-'), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function showroomBookingDate(now = new Date()) {
  return clock(now).date;
}

export function isShowroomBookingDate(date, now = new Date()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date || '') && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date && date >= showroomBookingDate(now);
}

export function showroomBookingTimes(date, now = new Date()) {
  if (!isShowroomBookingDate(date, now)) return [];
  const today = clock(now);
  return [...SLOT_MINUTES].filter(([, minute]) => date > today.date || minute > today.minutes).map(([slot]) => slot);
}

export function initialShowroomSlot(now = new Date()) {
  const today = showroomBookingDate(now);
  if (showroomBookingTimes(today, now).length) return { date: today, time: showroomBookingTimes(today, now)[0] };
  const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);
  return { date: tomorrow, time: showroomBookingTimes(tomorrow, now)[0] };
}
