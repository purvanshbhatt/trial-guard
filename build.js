// Builds the site into dist/. Run: node build.js   (BASE=https://your.domain node build.js)
const fs = require('fs'), path = require('path');
const { build } = require('./scaffold.js');
const TOOL = fs.readFileSync(path.join(__dirname, 'src/tool.html'), 'utf8');

const MORE = `<section class="sec"><div class="wrap">
  <h2>No bank login. No monthly fee to stop monthly fees.</h2>
  <p class="lede">Most subscription apps find your charges by reading your bank transactions, and many put cancellation help behind a paid plan. Trial Guard works from what you tell it and reminds you through the calendar you already use.</p>
  <table class="compare"><thead><tr><th></th><th>Trial Guard</th><th>Bank-linking subscription apps</th></tr></thead><tbody>
    <tr><td>Bank or card login</td><td>Never</td><td>Usually required to get started</td></tr>
    <tr><td>Where your data lives</td><td>Only in your browser</td><td>On the company's servers</td></tr>
    <tr><td>Reminders</td><td>In your own calendar, days before each charge</td><td>App notifications</td></tr>
    <tr><td>Free trials</td><td>Tracked with a "cancel by" reminder</td><td>Often only seen after the first charge</td></tr>
    <tr><td>Cost</td><td>Free</td><td>Free tier, with key features on a paid plan</td></tr>
  </tbody></table>
</div></section>
<section class="sec"><div class="wrap">
  <h2>How it works</h2>
  <ol class="steps">
    <li><h3>Add what you pay for</h3><p>Name, price, how often, and the next charge date. Mark free trials so you get a "cancel by" reminder.</p></li>
    <li><h3>See the real total</h3><p>Weekly, monthly and yearly plans become one number for the month and the year.</p></li>
    <li><h3>Get warned in time</h3><p>Download one calendar file and every renewal shows up days before it charges, on your phone and laptop.</p></li>
  </ol>
</div></section>
<section class="sec"><div class="wrap"><h2>Questions</h2><div class="prose">{{FAQ}}</div></div></section>`;

const FAQ = [
  ['Do you see my subscriptions?', 'No. Everything is stored in your browser on this device and never uploaded. The page is not allowed to send anything over the network, which you can check in your browser\'s developer tools.'],
  ['How do the reminders work?', 'Add reminders to my calendar downloads one .ics file. Open it and your calendar app (Google, Apple, Outlook) adds an event a few days before each charge, with an alert at 9 am. Renewals repeat on their own.'],
  ['What if I clear my browser data?', 'Your list is deleted with it. Use Back up to save a file, and Restore to load it on this or another device.'],
  ['Can it cancel subscriptions for me?', 'No. It tells you what to cancel and when, and you can save each service\'s cancel page with it. Cancelling yourself is usually a few clicks and nobody needs your login.'],
  ['Is it free?', 'Yes, with no account and no ads. It is funded by people who buy the author a coffee.'],
];
// Page-specific answers, so each landing page answers its own search on its own (and isn't a near-copy of the home page).
const ANSWERS = {
  'free-trial-reminder': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>How do I get reminded before a free trial charges me?</h2>
  <p>Add the trial with its start date and length. Trial Guard works out the day it turns into a paid plan and gives you a calendar file with a reminder before that day, two days before by default. The reminder lives in the calendar you already check, so it reaches you even if you never open this site again.</p>
  <h2>Three habits that stop surprise charges</h2>
  <ol>
    <li><strong>Log the trial the minute you start it.</strong> The start date is the one detail you can't look up later.</li>
    <li><strong>Check whether you can cancel straight away.</strong> Subscriptions billed through the App Store and Google Play keep working until the trial ends even if you cancel on day one, so cancelling early costs nothing there. Some other services end access as soon as you cancel, so check first.</li>
    <li><strong>Keep the reminder a day or two early.</strong> That leaves time if cancelling takes more than one click, or the account needs a password reset first.</li>
  </ol>
</div></div></section>`,
  'subscription-cost-calculator': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>How much do my subscriptions cost per year?</h2>
  <p>Multiply each monthly price by 12 and each weekly price by 52, then add the yearly ones. Small monthly charges add up quickly, and seeing the yearly figure is usually what makes people cancel.</p>
  <h2>Worked example</h2>
  <table class="compare"><thead><tr><th>Subscription (example prices)</th><th>Billed</th><th>Per year</th></tr></thead><tbody>
    <tr><td>Video streaming, $15.99</td><td>Monthly</td><td>$191.88</td></tr>
    <tr><td>Music, $11.99</td><td>Monthly</td><td>$143.88</td></tr>
    <tr><td>Cloud storage, $2.99</td><td>Monthly</td><td>$35.88</td></tr>
    <tr><td>Gym, $40.00</td><td>Monthly</td><td>$480.00</td></tr>
    <tr><td>Software licence, $99.00</td><td>Yearly</td><td>$99.00</td></tr>
  </tbody></table>
  <p>That is $70.97 a month plus one yearly bill, or $950.64 a year. Add yours above and Trial Guard shows the same monthly and yearly totals.</p>
</div></div></section>`,
  'rocket-money-alternative': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>Is there a subscription tracker that doesn't need my bank login?</h2>
  <p>Yes. Trial Guard tracks subscriptions and free trials from what you type in, so it never sees your bank account. Rocket Money finds subscriptions by reading your transactions, which means linking a checking account, even on its free version.</p>
  <table class="compare"><thead><tr><th></th><th>Trial Guard</th><th>Rocket Money</th></tr></thead><tbody>
    <tr><td>Bank login needed</td><td>No</td><td>Yes, at least one checking account</td></tr>
    <tr><td>Finds subscriptions for you</td><td>No, you add them (about two minutes from a recent statement)</td><td>Yes, from your transactions</td></tr>
    <tr><td>Cancels for you</td><td>No, it reminds you in time to cancel</td><td>Concierge cancellation on its paid plan</td></tr>
    <tr><td>Price</td><td>Free</td><td>Free, with a paid Premium plan</td></tr>
    <tr><td>Where your data lives</td><td>In your browser, with a backup file</td><td>On the company's servers</td></tr>
  </tbody></table>
  <p>The trade-off is plain: a bank-linked app does the finding for you; Trial Guard gives up that convenience so your banking stays private.</p>
</div></div></section>`,
};

const page = (slug, nav, preset, title, desc, h1, lede, faq = FAQ) => ({ slug, nav, preset, title, desc, faq,
  body: TOOL.replace('{{H1}}', h1).replace('{{LEDE}}', lede) + (ANSWERS[slug] || '') + MORE });

build({
  root: __dirname, name: 'Trial Guard', slug: 'trial-guard', themeColor: '#0f766e', category: 'FinanceApplication',
  scripts: ['lib.js', 'assets/app.js'],
  logo: '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2l10 4v7c0 6.5-4.2 11-10 13C8.2 24 4 19.5 4 13V6z" fill="#0f766e"/><path d="M9 13.5l3.5 3.5L19 10.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  llms: 'Trial Guard tracks subscriptions and free trials without linking a bank account. It totals what you pay per month and per year, lists charges due in the next 30 days, and exports a calendar file (.ics) with a reminder before each renewal or trial conversion. Data stays in the browser, with JSON backup and CSV export.',
  privacy: 'Your list is stored in this browser\'s local storage on your device. Back up and Restore use files you choose.',
  pages: [
    page('', 'Tracker', 'all', 'Free Trial and Subscription Tracker, No Bank Login | Trial Guard',
      'Track subscriptions and free trials, see your real yearly total, and get calendar reminders before every charge. No bank login, no account, nothing uploaded.',
      'Catch every charge before it hits', 'Track subscriptions and free trials, see what they really cost you a year, and get a reminder in your own calendar days before each charge. No bank login and no account.'),
    page('free-trial-reminder', 'Free trial reminder', 'trial', 'Free Trial Reminder Before You\'re Charged | Trial Guard',
      'Never pay for a free trial you forgot. Add the trial end date and get a calendar reminder to cancel days before it converts. Free, no account or bank login.',
      'Free trial reminder that actually reminds you', 'Signing up for a free trial? Add it here, then add the reminder to your calendar. You\'ll get an alert days before the first charge, while there\'s still time to cancel.',
      [['How far ahead should I be reminded?', 'Two or three days is a good default. Some services charge early in the morning on the last day, so do not leave it to the day itself.'], ...FAQ]),
    page('subscription-cost-calculator', 'Yearly cost', 'cost', 'Subscription Cost Calculator: Your Yearly Total | Trial Guard',
      'Add up every subscription, weekly, monthly or yearly, and see what you really pay per month and per year. Free subscription calculator, nothing uploaded.',
      'What do your subscriptions really cost?', 'Monthly fees look small one at a time. Add yours to see the real monthly and yearly total, and how much you save each time you cancel one.',
      [['How is the yearly total worked out?', 'Weekly plans count 52 times, monthly 12 times, every 3 months 4 times and yearly once. Free trials are shown separately until they turn into paid plans.'], ...FAQ]),
    page('rocket-money-alternative', 'Without bank login', 'all', 'Rocket Money Alternative Without Linking Your Bank | Trial Guard',
      'Track subscriptions and get renewal reminders without connecting your bank account. A free, private alternative to bank-linking apps like Rocket Money.',
      'Track subscriptions without handing over your bank login', 'Apps like Rocket Money find subscriptions by connecting to your bank account. If you\'d rather not, Trial Guard tracks them from what you enter and reminds you through your own calendar, free.',
      [['How is this different from Rocket Money?', 'Rocket Money connects to your bank account to find recurring charges and offers cancellation help on its paid plan. Trial Guard never connects to a bank: you add subscriptions yourself, and it keeps them on your device and reminds you before each charge.'], ...FAQ]),
  ],
});
