# Life HQ

The front door to Ru's apps: https://plumpavo59.github.io/life-hq/

- **Home** (`index.html`): the day, a Kindle-style grid of apps (Today, Log, Sort, Health, Money, Systems, Plant Room, Maru, Website), and the next AI credit reset. Grey tiles aren't connected yet.
- **One device key for everything.** Pairing lives in `localStorage` as `hl.endpoint`, `hl.token` and `hl.device`, the same keys the Dashboard (`/health-log/`) uses. Every app on `plumpavo59.github.io` shares it. Tokens are issued by the **Ru - Inbox Receiver** Apps Script (Api.gs v98+); only their hashes are kept there, and every pairing, approval and removal is logged in Life HQ › Device access.
- **New devices and shortcuts** ask for access and are approved from a connected device (Settings › Devices). Both screens show the same 4-letter code. Fallback for a first device: a setup code from the receiver's `pairNewDevice` (starts `HQ1.`).
- **Home-screen shortcuts** (`go.html#to=<page>&p=<receiver id>`): Settings › Devices › Shortcut to makes the link. `go.html` deliberately has no manifest, so iPhone keeps the exact address as the icon's start page. Pages are listed in `lhq.js` › `PAGES`; Dashboard tabs (`#tab=log` etc.) need Dashboard v98.
- **Settings** (`settings.html`, the cog on Life HQ and on every Dashboard tab): one page for both apps. It says which device it's set for. Suggest box first, then Theme; Dashboard (tabs, start tab, share link) and Devices (approvals, rename, remove, shortcuts, alerts) fold away. Rename needs receiver Api.gs v99. Suggestions (sent to the inbox as "<App>: …") and version checks. `#from=<path>` sets where the back arrow returns.
- **Themes**: Auto, Paper, Night (lemer.co.uk black and amber), E-ink (pure black on white, no motion). Saved per device as `lhq.theme` and used by every page, the Dashboard included (v100+).
- Shared files used by other pages: `lhq.js` (pairing, receiver calls, theme) and `lhq.css` (look). The Systems Hub loads both.

Not here yet: the website control panel (Apps Script, Google sign-in only) and Maru (shared with Mara, stays as it is; its tile opens it in a new window).
