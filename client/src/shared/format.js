// Money is handled in fils (1 JD = 1000 fils), matching the database's numeric(10,3).
export const fils = (x) => Math.round(Number(x) * 1000);
export const TZ = 'Asia/Amman';

export function createFormat(ar) {
  // Latin digits in Arabic too, as Jordanian shops and receipts normally show them.
  const locale = ar ? 'ar-JO-u-nu-latn' : 'en-GB';
  return {
    money: (f) => {
      const v = (Number(f) / 1000).toFixed(3).replace(/0$/, '');
      return ar ? `${v} د.أ` : `JD ${v}`;
    },
    dateTime: (t) => new Date(t).toLocaleString(locale, { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }),
    date: (t) => new Date(t).toLocaleDateString(locale, { timeZone: TZ, dateStyle: 'medium' }),
  };
}

// 'YYYY-MM-DD' for a moment, in Amman time. Used to group orders by day.
export const dayKey = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ });
export const debounceMs = 300;
