# Store listing data

Paste-ready answers for the store dashboards. Source of truth for facts:
`wxt.config.ts` (permissions) and the extension code. Copy voice comes from
`brand.json`.

---

## Chrome Web Store

### Store listing

**Name** (from manifest): Latebro

**Short description** (132 chars, from manifest):

```text
A powerful set of utility tools in your browser - formatters, encoders, generators, a CSV editor and Excel viewer and more.
```

**Detailed description** (limit 10,000 chars):

```text
Latebro is a set of free utility tools that run entirely in your browser. Nothing you paste, open or pick ever leaves your device. No account, no ads, open source.

ON THE PAGE
Five tools read the page you are on, right from the popup:
- Color Picker: click anything to get its color, the palette and contrast
- Font Finder: see which fonts, sizes and weights a page really uses
- Page Screenshot: capture the full page as one PNG
- Page to Markdown: copy the page as clean Markdown
- DNS Flush: clear cached data so a moved site loads right

IN THE POPUP
- Password Maker: strong passwords and passphrases, generated locally
- Notes: a scratchpad that stays on your computer
- Open Graph Preview: see how a page looks when shared
- Lorem Ipsum Generator: filler text for designs

ON THE WEBSITE (opens full-size)
- JSON Editor and YAML Editor: format, validate, convert
- Token Reader: decode a JWT and read its claims
- cURL Converter: turn a cURL command into fetch, axios and more
- Diff Checker: see what changed between two texts
- CSV Editor and Excel Viewer: open files as an editable table, no upload
- Fake Data Generator and Phone Number Generator: sample data
- Rate & Profit Calculator: freelance rate, margin and markup
- Invoice & Quote Generator: invoices and quotes as PDF, no signup
- Image Annotator: arrows, boxes and notes on screenshots

Everything is processed on your computer. The extension reads a page only when you run a tool on it, and it collects no data.

Source code: https://github.com/tonmoydeb404/latebro
```

### Single purpose (limit 1,000 chars)

```text
Latebro's single purpose is to give users quick access to small utility tools that work entirely on their own device, directly from the browser toolbar: format and convert text, decode tokens, generate passwords and sample data, take notes, and inspect or capture the page they are viewing. Every tool runs locally; nothing is uploaded to any server.
```

### Permission justifications (limit 1,000 chars each)

**storage**

```text
Used to save the user's own data locally on their device: notes added from the context menu or typed in the popup, the picked-color history, and the light/dark theme preference. All of it stays in local extension storage. Nothing is synced to a server and no data is read from anywhere else.
```

**activeTab**

```text
Required by the page tools (Color Picker, Font Finder, Page Screenshot, Page to Markdown). Access to a tab is granted only when the user explicitly runs one of these tools from the popup or uses its keyboard shortcut. The extension never inspects any tab without that user action.
```

**scripting**

```text
Used together with activeTab to run the page tools on the tab the user chose: injecting the small inspection script that reads font and style information, samples a clicked color, extracts the page text as Markdown, or captures the page image. Nothing is injected until the user runs a tool, and the injected script talks only to the extension.
```

**downloads**

```text
Used only by the Page Screenshot tool to save the captured page image as a PNG file to the user's Downloads folder, when the user clicks download. The extension never reads or modifies the user's downloads.
```

**browsingData**

```text
Used only by the DNS Flush tool, which clears the browser's HTTP cache so a recently moved site loads correctly. It runs only when the user clicks the tool, and it removes only cache data: no cookies, no history, no passwords, no other site data.
```

**contextMenus**

```text
Adds a single right-click item, "Add to note", so the user can clip a text selection into the popup's Notes tool. The selected text is stored locally with the note. No other menu items are added.
```

**Host permission** (`https://latebro.tonmoydeb.com/*`)

```text
This host permission covers only Latebro's own companion website, where the full-size versions of the tools live. The extension opens that site when the user launches a website tool or follows the link in the popup. The extension does not read, modify or exchange data with any other site, and this permission grants no access to other hosts.
```

### Data usage

All answers below are user-facing (the dashboard shows them publicly).

**What user data is collected?** None. Answer **No** to every category:

| Category                            | Answer |
| ----------------------------------- | ------ |
| Personally identifiable information | No     |
| Health information                  | No     |
| Financial and payment information   | No     |
| Authentication information          | No     |
| Personal communications             | No     |
| Location                            | No     |
| Web history                         | No     |
| User activity                       | No     |
| Website content                     | No     |

Note on **Website content**: the page tools read the current tab's text,
colors, fonts or pixels, but only on the user's explicit action and only to
show the result in the popup or save it to the user's disk. Nothing is
transmitted anywhere, so nothing is collected.

**Certifications** (all three, required to publish):

- ✅ I do not sell or transfer user data to third parties, outside of the approved use cases.
- ✅ I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- ✅ I do not use or transfer user data to determine creditworthiness or for lending purposes.

### Privacy policy URL

```text
https://latebro.tonmoydeb.com/privacy
```

Served by the website's `/privacy` route (shipped with every build; no data
is collected, so the policy mainly documents local storage).

---

## Firefox Add-ons (AMO)

**Summary** (163/250 chars):

```text
Free tools that run in your browser: formatters, decoders, generators, a CSV editor and Excel viewer. Nothing you paste or open is uploaded. No account, no ads, open source.
```

**Description**: reuse the Chrome detailed description above (AMO allows
HTML; wrap tool names in `<strong>` if desired).

**Data collection**: the build already declares
`browser_specific_settings.gecko.data_collection_permissions.required:
["none"]` (`wxt.config.ts`), so answer "No data collection" in the AMO
privacy form to match.

**Support/contact**: use the GitHub repo
(`https://github.com/tonmoydeb404/latebro`) for the support URL and the
website (`https://latebro.tonmoydeb.com`) for the homepage.
