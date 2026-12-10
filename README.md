# Trial Guard

Catch free trials and subscriptions before they charge.

**Live:** https://trial-guard.vercel.app

**For:** Anyone paying for streaming, apps and memberships, especially people who don't want to give an app their bank login.

## Why it exists

Subscription apps like Rocket Money read your bank transactions and put cancellation help on a paid plan. Trial Guard works from what you enter, shows the real monthly and yearly total, and reminds you through your own calendar.

## Features

- Monthly and yearly totals across weekly, monthly, quarterly and yearly plans
- Free trials tracked separately with a "cancel by" reminder
- Next-30-days list with urgent charges highlighted
- One .ics calendar file with an alert before every charge (RFC 5545, recurring renewals)
- "I cancelled it" tracks how much you have saved per year
- JSON backup and restore, CSV export, 15 currencies

## Private by design

Everything runs in your browser. Every page ships a Content-Security-Policy with `connect-src 'none'`, so the browser itself refuses to send anything to a server. You can check it in DevTools under Network. No account, cookies, analytics or ads.

## Run, test, build

```
node test.js     # core logic tests
node build.js    # builds dist/ (BASE=https://your.domain node build.js for your own domain)
cd dist && python3 -m http.server 8000
```

No npm dependencies. `lib.js` holds the logic (tested in `test.js`), `assets/app.js` the interface, `src/` the page markup, and `scaffold.js` generates every page with its SEO tags, sitemap, robots.txt and llms.txt. The build fails if a page breaks the SEO rules (one H1, title of 65 characters or less, description of 160 or less).

## Deploy

Import the repo in Vercel; `vercel.json` already holds the build command, output folder and security headers. On Cloudflare Pages, set build command `node build.js`, output directory `dist`, and copy the headers from `vercel.json` into a `_headers` file.

## Credits

Made by [Purvansh Bhatt](https://purvanshbhatt.github.io/). If it helped you, [buy me a coffee](https://buymeacoffee.com/purvanshbhatt).

Font: self-hosted under the SIL Open Font License (`assets/FONT-LICENSE.txt`). 

MIT licensed.
