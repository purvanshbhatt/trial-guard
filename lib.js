// Trial Guard core: subscription maths, upcoming charges, calendar reminders and backup validation. No DOM, no network.
(function (root) {
  const CYCLES = { week: 'every week', month: 'every month', quarter: 'every 3 months', year: 'every year' };
  const PER_YEAR = { week: 52, month: 12, quarter: 4, year: 1 };

  // Dates are plain 'YYYY-MM-DD' strings handled in UTC, so time zones never shift a charge day.
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const fmt = t => new Date(t).toISOString().slice(0, 10);
  const today = () => { const d = new Date(); return fmt(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  function addCycle(date, cycle, n = 1) {
    const d = new Date(parse(date));
    if (cycle === 'week') return fmt(d.getTime() + 7 * n * 864e5);
    const months = (cycle === 'month' ? 1 : cycle === 'quarter' ? 3 : 12) * n;
    const day = d.getUTCDate(), target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(day, last)); // Jan 31 + 1 month = Feb 28 (or 29)
    return fmt(target.getTime());
  }
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  // A charge date in the past rolls forward to the next one, counted from the original day of the month.
  function nextCharge(sub, on = today()) {
    if (sub.trial || sub.next >= on) return sub.next;
    let n = 1, d;
    while ((d = addCycle(sub.next, sub.cycle, n)) < on) n++;
    return d;
  }
  const yearlyCents = s => Math.round(s.cents * PER_YEAR[s.cycle]);
  const monthlyCents = s => Math.round(s.cents * PER_YEAR[s.cycle] / 12);

  function summary(subs, on = today(), window = 30) {
    const active = subs.filter(s => !s.cancelled), paying = active.filter(s => !s.trial), trials = active.filter(s => s.trial);
    const upcoming = active.map(s => ({ s, date: nextCharge(s, on) }))
      .map(x => ({ ...x, days: daysBetween(on, x.date) }))
      .filter(x => x.days >= 0 && x.days <= window)
      .sort((a, b) => a.date.localeCompare(b.date) || a.s.name.localeCompare(b.s.name));
    return {
      monthly: paying.reduce((t, s) => t + monthlyCents(s), 0),
      yearly: paying.reduce((t, s) => t + yearlyCents(s), 0),
      trialsYearly: trials.reduce((t, s) => t + yearlyCents(s), 0),
      saved: subs.filter(s => s.cancelled).reduce((t, s) => t + yearlyCents(s), 0),
      upcoming, upcomingCents: upcoming.reduce((t, x) => t + x.s.cents, 0),
    };
  }

  // ---------- Calendar file (RFC 5545) ----------
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  function fold(line) { // lines over 75 octets continue on the next line after a space
    const out = []; let cur = '', len = 0;
    for (const ch of line) {
      const b = new TextEncoder().encode(ch).length;
      if (len + b > 75) { out.push(cur); cur = ' '; len = 1; }
      cur += ch; len += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function ics(subs, { on = today(), money = c => (c / 100).toFixed(2), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z' } = {}) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trial Guard//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const s of subs.filter(x => !x.cancelled)) {
      const charge = nextCharge(s, on), remind = fmt(parse(charge) - (s.remindDays || 0) * 864e5);
      const start = remind < on ? on : remind;
      const what = s.trial ? `Cancel ${s.name} before the trial converts` : `${s.name} renews`;
      const desc = `${s.name} charges ${money(s.cents)} on ${charge}${s.trial ? ' when the free trial ends' : ` (${CYCLES[s.cycle]})`}. Cancel before then if you don't want it.${s.cancelUrl ? ' Cancel here: ' + s.cancelUrl : ''}`;
      L.push('BEGIN:VEVENT', `UID:${s.id}-${charge}@trial-guard`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${start.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${fmt(parse(start) + 864e5).replace(/-/g, '')}`,
        `SUMMARY:${icsText(`${what}: ${money(s.cents)} on ${charge}`)}`, `DESCRIPTION:${icsText(desc)}`);
      if (!s.trial) L.push(`RRULE:FREQ=${s.cycle === 'week' ? 'WEEKLY' : s.cycle === 'year' ? 'YEARLY' : 'MONTHLY'}${s.cycle === 'quarter' ? ';INTERVAL=3' : ''}`);
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(what)}`, 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  // ---------- Backup import: a file from anywhere, so check every field ----------
  function validate(data) {
    const list = Array.isArray(data) ? data : data && Array.isArray(data.subs) ? data.subs : null;
    if (!list) throw new Error('This is not a Trial Guard backup');
    return list.map((s, i) => {
      const bad = m => { throw new Error(`Item ${i + 1}: ${m}`); };
      if (typeof s.name !== 'string' || !s.name.trim() || s.name.length > 120) bad('needs a name');
      if (!Number.isInteger(s.cents) || s.cents < 0 || s.cents > 1e9) bad('has an invalid price');
      if (!CYCLES[s.cycle]) bad('has an unknown billing cycle');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s.next) || isNaN(parse(s.next))) bad('has an invalid date');
      const url = typeof s.cancelUrl === 'string' && /^https?:\/\//i.test(s.cancelUrl) ? s.cancelUrl.slice(0, 500) : '';
      return { id: String(s.id || Math.random().toString(36).slice(2)).replace(/[^\w-]/g, '').slice(0, 40) || 'x' + i, name: s.name.trim(), cents: s.cents,
        currency: /^[A-Z]{3}$/.test(s.currency) ? s.currency : 'USD', cycle: s.cycle, next: s.next, trial: !!s.trial,
        remindDays: [0, 1, 2, 3, 7].includes(s.remindDays) ? s.remindDays : 2, category: String(s.category || '').slice(0, 40),
        cancelUrl: url, cancelled: !!s.cancelled };
    });
  }

  const TG = { CYCLES, PER_YEAR, addCycle, nextCharge, daysBetween, yearlyCents, monthlyCents, summary, ics, validate, today, fold };
  if (typeof module !== 'undefined') module.exports = TG; else root.TG = TG;
})(this);
