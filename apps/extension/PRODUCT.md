# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Mostly ordinary, non-technical people (the owner's words: "a dumb user application"): they are looking at some web page and want one small thing done, such as grabbing a color, seeing which font a page uses, saving the whole page as a picture, copying a page as text, making a password, or jotting a note. A minority are developers who use the same popup for JSON, JWT or diff work, but the popup is designed for the first group. Light mode is the default.

## Product Purpose
The extension popup (360x600) is the quick-access face of Latebro: free tools that run in the browser and never upload anything. Success: someone opens it, understands within a second what each tool does, gets the result in one or two clicks, and does not feel they are using a developer app.

## Positioning
Page tools (color, fonts, screenshot, page to text, open graph preview) only work from the extension, so they lead. Everything stays on the person's computer. Bigger tools open on the website.

## Operating Context
Opened from the toolbar for seconds at a time, over whatever page the person is on. Fixed popup size of 360x600. Most tools run inside the popup; website tools open a new tab.

## Capabilities and Constraints
- Popup tools: Color Picker, Font Finder, Page Screenshot, Page to Markdown, Password Maker, Notes, Open Graph Preview, Lorem Ipsum Generator. 12 more tools open on the website.
- **In-page tool windows** ("panels") for tools that need instant feedback on the page: the eyedropper result and Font Finder continue in a draggable window inside the tab (top-right by default, position kept for the tab session, one window at a time). They render the real tool components in a closed shadow root with the real theme CSS, so they match the popup exactly. Launches go through the background (`latebro:open-panel`); every launch stops the open window first.
- The popup always starts from the tool list; nothing about the open tool is persisted.
- Yes/no choices must be checkboxes or radio buttons with plain labels, never pressed-looking toggle buttons. No jargon in labels; explain in plain words.
- A tool shown under "Recently used" must not be repeated in the main tool list.
- Built from shadcn components in `@workspace/ui`; theme tokens only. Storage keys use the `latebro:` prefix.
- Both light and dark must work; light is the default and the popup does not follow the system theme.

## Brand Commitments
Name: Latebro. Tagline: "Free tools that run in your browser". Logo: `public/logo.svg` (ink L-arrow on the lime signal tile).

## Evidence on Hand
Real tool registry only. No ratings, user counts or store links exist; do not invent them.

## Product Principles
- A non-technical person should never have to guess what a control does.
- One tool, one job, one obvious primary action.
- Privacy stated plainly, not as jargon.
- Calm and trustworthy over clever.

## Accessibility & Inclusion
Large click targets, readable contrast in both themes, visible keyboard focus, no meaning carried by color alone.
