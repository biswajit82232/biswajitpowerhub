import { isValidName, isValidPhone, normalizeIndianMobile } from './validation.js';

export const BATTERY_SERVICE_PATH = '/service/battery';
export const BATTERY_SERVICE_ADMIN_LABEL = 'Battery warranty check';
const TIME_MINUTES = new Map([['10:00 AM',600],['11:30 AM',690],['1:00 PM',780],['3:00 PM',900],['4:30 PM',990],['6:00 PM',1080]]);
export const BATTERY_SERVICE_TIMES = [...TIME_MINUTES.keys()];
const TAG_V2 = '[bph:battery-service:v2]\n';
const TAG_PATTERN = /^\[bph:battery-service:v1;loaner=([01])\]\n/;

export function showroomDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const read = (type) => parts.find((part) => part.type === type).value;
  return [read('year'), read('month'), read('day')].join('-');
}

export function availableBatteryServiceTimes(date, now = new Date()) {
  const today = showroomDate(now);
  if (!date || date > today) return BATTERY_SERVICE_TIMES;
  if (date < today) return [];
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const value = (type) => Number(parts.find((part) => part.type === type).value);
  const minute = value('hour') * 60 + value('minute');
  return BATTERY_SERVICE_TIMES.filter((time) => TIME_MINUTES.get(time) > minute);
}

export function batteryServiceErrors({ name, phone, date, time, model, details, address, invoice, serial }, now = new Date()) {
  const today = showroomDate(now);
  const errors = {};
  if (!isValidName(name) || name.trim().length > 100) errors.name = 'form.errName';
  if (!isValidPhone(phone)) errors.phone = 'form.errPhone';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')
    || !Number.isFinite(Date.parse(date))
    || new Date(date).toISOString().slice(0, 10) !== date || date < today) errors.date = 'batteryService.errDate';
  if (!availableBatteryServiceTimes(date, now).includes(time)) errors.time = 'batteryService.errTime';
  if (!(model || '').trim() || (model || '').trim().length > 80) errors.model = 'batteryService.errModel';
  if (!(address || '').trim() || (address || '').trim().length > 160) errors.address = 'batteryService.errAddress';
  if ((invoice || '').trim().length > 60) errors.invoice = 'batteryService.errReference';
  if ((serial || '').trim().length > 60) errors.serial = 'batteryService.errReference';
  if ((details || '').trim().length > 500) errors.details = 'batteryService.errDetails';
  return errors;
}

export function buildBatteryServiceRow(input, { id, visitorId, attribution }) {
  if (Object.keys(batteryServiceErrors(input)).length) throw new Error('Invalid battery service request.');
  return {
    id,
    name: input.name.trim(),
    phone: normalizeIndianMobile(input.phone),
    preferred_date: input.date,
    preferred_time: input.time,
    service_kind: 'paid', // Transport only; existing database enum has no battery category.
    details: TAG_V2 + JSON.stringify({
      loaner: input.loaner === true,
      address: input.address.trim(),
      invoice: (input.invoice || '').trim(),
      serial: (input.serial || '').trim(),
      notes: (input.details || '').trim(),
    }),
    scooter: (input.model || '').trim() || null,
    scooter_id: null,
    visitor_id: visitorId,
    attribution,
  };
}

export function describeServiceBooking(row) {
  const details = String(row?.details || '');
  if (row?.service_kind === 'paid' && details.startsWith(TAG_V2)) {
    try {
      const metadata = JSON.parse(details.slice(TAG_V2.length));
      const field = (key, max) => typeof metadata?.[key] === 'string' ? metadata[key].slice(0, max) : '';
      return {
        kind: 'battery',
        loaner: metadata?.loaner === true,
        address: field('address', 160),
        invoice: field('invoice', 60),
        serial: field('serial', 60),
        details: field('notes', 500),
      };
    } catch {
      // Preserve ordinary workshop details if this isn't a valid marked request.
    }
  }
  const match = row?.service_kind === 'paid' ? details.match(TAG_PATTERN) : null;
  return match
    ? { kind: 'battery', loaner: match[1] === '1', details: details.slice(match[0].length) }
    : { kind: row?.service_kind, loaner: false, details };
}

export function isSameBookingRetry(error) {
  return error?.code === '23505' && /\bservice_bookings_pkey\b/.test(error.message || '');
}
