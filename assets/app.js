{
const $ = s => document.querySelector(s);
const KEY = 'trial-guard-v1';
const NAMES = ['Netflix', 'Spotify', 'Apple Music', 'Apple TV+', 'iCloud+', 'Disney+', 'Hulu', 'Max', 'Peacock', 'Paramount+', 'YouTube Premium', 'Amazon Prime', 'Audible', 'Kindle Unlimited', 'Google One', 'Dropbox', 'Microsoft 365', 'Adobe Creative Cloud', 'ChatGPT Plus', 'Claude Pro', 'Duolingo', 'Headspace', 'Calm', 'Peloton', 'Strava', 'LinkedIn Premium', 'Xbox Game Pass', 'PlayStation Plus', 'Nintendo Switch Online', 'Gym membership', 'Meal kit', 'News subscription', 'VPN', 'Password manager', 'Cloud storage'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'JPY', 'AED', 'SGD', 'CHF', 'SEK', 'NZD', 'MXN', 'BRL', 'ZAR'];
$('#names').innerHTML = NAMES.map(n => `<option value="${n}">`).join('');
$('#currency').innerHTML = CURRENCIES.map(c => `<option>${c}</option>`).join('');

const plus = d => new Date(Date.parse(TG.today()) + d * 864e5).toISOString().slice(0, 10);
const EXAMPLES = () => [
  { id: 'ex1', name: 'Fitness app', cents: 1299, cycle: 'month', next: plus(2), trial: true, remindDays: 2 },
  { id: 'ex2', name: 'Video streaming', cents: 1549, cycle: 'month', next: plus(6), trial: false, remindDays: 2 },
  { id: 'ex3', name: 'Music streaming', cents: 1099, cycle: 'month', next: plus(13), trial: false, remindDays: 2 },
  { id: 'ex4', name: 'Gym membership', cents: 3500, cycle: 'month', next: plus(21), trial: false, remindDays: 3 },
  { id: 'ex5', name: 'Cloud storage', cents: 9999, cycle: 'year', next: plus(95), trial: false, remindDays: 7 },
].map(s => ({ ...s, currency: 'USD', category: '', cancelUrl: '', cancelled: false, example: true }));

let state;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
if (!state || !Array.isArray(state.subs)) state = { currency: 'USD', subs: EXAMPLES() };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keeps working for this visit */ } };
let editing = null;

const money = c => new Intl.NumberFormat(undefined, { style: 'currency', currency: state.currency }).format(c / 100);
const nice = d => new Date(Date.parse(d)).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const when = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render() {
  $('#currency').value = state.currency;
  const sum = TG.summary(state.subs);
  $('#t-month').textContent = money(sum.monthly);
  $('#t-year').textContent = money(sum.yearly);
  $('#t-extra').innerHTML = [sum.trialsYearly && `Free trials would add <b>${money(sum.trialsYearly)}</b> a year if you keep them.`, sum.saved && `You've saved <b>${money(sum.saved)}</b> a year by cancelling.`].filter(Boolean).join(' ');
  $('#upcoming').innerHTML = sum.upcoming.length ? sum.upcoming.map(({ s, date, days }) => {
    const urgent = days <= (s.remindDays || 0);
    return `<li class="${urgent ? 'urgent' : ''}"><span class="d">${nice(date)}</span><span class="n">${esc(s.name)}${s.trial ? ' <em>trial ends</em>' : ''}</span><span class="a num">${money(s.cents)}</span><span class="w">${urgent ? (s.trial ? 'Cancel ' : 'Renews ') + when(days) : when(days)}</span></li>`;
  }).join('') : '<li class="empty">Nothing charges in the next 30 days.</li>';
  const active = state.subs.filter(s => !s.cancelled), gone = state.subs.filter(s => s.cancelled);
  const row = s => `<tr class="${s.cancelled ? 'off' : ''}"><td><strong>${esc(s.name)}</strong>${s.trial ? ' <em class="tag">trial</em>' : ''}${s.cancelUrl ? ` <a href="${esc(s.cancelUrl)}" rel="noopener noreferrer">cancel page</a>` : ''}</td>
    <td class="num">${money(s.cents)} <span class="note">${TG.CYCLES[s.cycle]}</span></td><td>${s.cancelled ? 'Cancelled' : nice(TG.nextCharge(s))}</td><td class="num">${money(TG.yearlyCents(s))}/yr</td>
    <td class="acts">${s.cancelled ? `<button class="btn small" data-act="restore" data-id="${s.id}">Undo</button>` : `<button class="btn small" data-act="ics" data-id="${s.id}">Remind me</button><button class="btn small" data-act="edit" data-id="${s.id}">Edit</button><button class="btn small" data-act="cancel" data-id="${s.id}">I cancelled it</button>`}<button class="btn small" data-act="del" data-id="${s.id}" aria-label="Delete ${esc(s.name)}">Delete</button></td></tr>`;
  $('#table').innerHTML = state.subs.length ? `<thead><tr><th>Name</th><th class="num">Price</th><th>Next charge</th><th class="num">Per year</th><th></th></tr></thead><tbody>${[...active.sort((a, b) => TG.nextCharge(a).localeCompare(TG.nextCharge(b))), ...gone].map(row).join('')}</tbody>`
    : '<tbody><tr><td class="empty">Nothing here yet. Add your first subscription or free trial above.</td></tr></tbody>';
  const ex = state.subs.some(s => s.example);
  $('#clear-ex').hidden = $('#ex-note').hidden = !ex;
  $('#ics-all').disabled = !active.length;
}

function download(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const icsFor = subs => TG.ics(subs, { money });

// ---- Form ----
function resetForm() {
  editing = null; $('#form').reset();
  $('#f-next').value = new Date(Date.parse(TG.today()) + 7 * 864e5).toISOString().slice(0, 10);
  $('#f-trial').checked = document.body.dataset.preset === 'trial';
  $('#form-title').textContent = 'Add a subscription or free trial'; $('#f-save').textContent = 'Add it'; $('#f-cancel').hidden = true;
  trialLabel();
}
const trialLabel = () => { $('#f-next-l').firstChild.textContent = $('#f-trial').checked ? 'Trial ends (first charge)' : 'Next charge'; };
$('#f-trial').addEventListener('change', trialLabel);
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const err = $('#f-err'); err.hidden = true;
  const price = Number(String($('#f-price').value).replace(/[^\d.,]/g, '').replace(',', '.'));
  const url = $('#f-url').value.trim();
  const problem = !$('#f-name').value.trim() ? 'Give it a name.' : !(price >= 0) || !$('#f-price').value.trim() ? 'Enter the price, for example 9.99.' : !$('#f-next').value ? 'Pick the date of the next charge.' : url && !/^https?:\/\//i.test(url) ? 'The cancel link should start with https://' : '';
  if (problem) { err.textContent = problem; err.hidden = false; return; }
  const sub = { id: editing || Math.random().toString(36).slice(2, 10), name: $('#f-name').value.trim().slice(0, 120), cents: Math.round(price * 100), currency: state.currency, cycle: $('#f-cycle').value,
    next: $('#f-next').value, trial: $('#f-trial').checked, remindDays: +$('#f-remind').value, category: '', cancelUrl: url, cancelled: false };
  state.subs = editing ? state.subs.map(s => s.id === editing ? sub : s) : [...state.subs, sub];
  save(); resetForm(); render();
});
$('#f-cancel').addEventListener('click', resetForm);

// ---- Row actions ----
$('#table').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const s = state.subs.find(x => x.id === b.dataset.id); if (!s) return;
  const act = b.dataset.act;
  if (act === 'ics') return download(icsFor([s]), `${s.name.replace(/[^\w]+/g, '-').toLowerCase()}-reminder.ics`, 'text/calendar');
  if (act === 'edit') {
    editing = s.id;
    $('#f-name').value = s.name; $('#f-price').value = (s.cents / 100).toFixed(2); $('#f-cycle').value = s.cycle; $('#f-next').value = TG.nextCharge(s);
    $('#f-remind').value = String(s.remindDays); $('#f-trial').checked = s.trial; $('#f-url').value = s.cancelUrl || '';
    $('#form-title').textContent = 'Edit ' + s.name; $('#f-save').textContent = 'Save changes'; $('#f-cancel').hidden = false; trialLabel();
    $('#form').scrollIntoView({ block: 'center' }); $('#f-name').focus();
    return;
  }
  if (act === 'del' && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really delete?'; return; }
  if (act === 'del') state.subs = state.subs.filter(x => x !== s);
  if (act === 'cancel') s.cancelled = true;
  if (act === 'restore') s.cancelled = false;
  save(); render();
});

// ---- Toolbar ----
$('#ics-all').addEventListener('click', () => download(icsFor(state.subs), 'subscription-reminders.ics', 'text/calendar'));
$('#currency').addEventListener('change', e => { state.currency = e.target.value; save(); render(); });
$('#clear-ex').addEventListener('click', () => { state.subs = state.subs.filter(s => !s.example); save(); render(); $('#f-name').focus(); });
$('#export').addEventListener('click', () => download(JSON.stringify({ app: 'trial-guard', version: 1, currency: state.currency, subs: state.subs }, null, 2), `trial-guard-backup-${TG.today()}.json`, 'application/json'));
$('#csv').addEventListener('click', () => {
  const cell = v => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"';
  download(['name,price,currency,billed,next_charge,per_year,trial,cancelled', ...state.subs.map(s => [s.name, (s.cents / 100).toFixed(2), state.currency, TG.CYCLES[s.cycle], TG.nextCharge(s), (TG.yearlyCents(s) / 100).toFixed(2), s.trial, s.cancelled].map(cell).join(','))].join('\n'), 'subscriptions.csv', 'text/csv');
});
$('#import').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const subs = TG.validate(data);
    state = { currency: /^[A-Z]{3}$/.test(data.currency) ? data.currency : state.currency, subs };
    save(); render();
  } catch (err) { alertBox(err instanceof SyntaxError ? 'That file is not a valid backup.' : err.message); }
});
function alertBox(msg) { const p = $('#f-err'); p.textContent = msg; p.hidden = false; p.scrollIntoView({ block: 'center' }); }

resetForm();
render();
if (document.body.dataset.preset === 'trial') $('#f-name').placeholder = 'e.g. Streaming free trial';
}
