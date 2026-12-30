# Phase 3 Synced Philegram Personal Folders Discussion Log

The [phase context](03-CONTEXT.md) records the decisions for planning. This log preserves the options considered.

**Date** 2026-12-30

## Branding and layout

### How should Phase 3 use the artwork in logo.png?

Keep the artwork and adapt it for small icons.

Options considered

- Keep the artwork and adapt it for small icons
- Use the image as-is everywhere
- Refine the artwork before using it

### How far should the layout refresh go?

Polish the existing desktop and mobile layout with some inspiration from the mockups, especially 2.1 and 2.2. The repo has ideas/2.1.webp and ideas/2.webp. The latter is assumed to be the intended 2.2 reference.

Options considered

- Polish the existing layout
- Rework the desktop layout
- Focus on mobile first

### How should the references influence colors?

Keep Philegram’s current palette and borrow layout cues.

Options considered

- Keep the current palette
- Use the cool palette in dark mode
- Bring bronze into the interface

### Which area should get the most polish?

Chat list and details. Prioritize readable previews, clear actions, and shared-file organization.

Options considered

- Chat list and details
- Conversation and composer
- Personal folder navigation

## Phone login

### What happens when a user pastes an international number?

Accept a full international number and update the country picker when its country is unambiguous.

Options considered

- Accept full number and update picker when clear
- Ask for confirmation when calling codes differ
- Require country selection and local number

### What should the country picker show on the first visit?

Suggest a country from the browser language's explicit region. Let users override it. Do not use IP or location.

Options considered

- Suggest from browser locale
- No initial country
- Fixed default country

### What if the browser language has no region?

Show Select country and still accept a pasted full international number.

Options considered

- Show Select country and accept full number
- Use a fixed fallback country

### How should people find a country?

Support searching by country name or calling code.

Options considered

- Search by country name or calling code
- Browse an alphabetical list

## Telegram settings

### Which Settings sections should Phase 3 cover?

Use the supplied Settings overview as a functional reference for Devices, Data and Storage, Privacy and Security, Themes and Chats, Interface, Chat Folders, and Language. Use Philegram’s own design.

Options considered

- Review all five existing sections
- Focus on privacy, notifications, and devices
- Focus on General and Data and Storage

### What can users manage in Chat Folders?

Manage both Telegram and Philegram Personal folders with clear workspace labels. Keep Personal folders separate from Telegram folders.

Options considered

- Manage Personal and browse Telegram folders
- Manage both folder types with clear workspace labels
- Manage Personal only

### Where should the folder controls from the screenshot live?

Keep folder appearance, badge counts, Archive as Folder, folder creation and ordering, and recommended folders together in Chat Folders. Keep All Chats built in.

Options considered

- Keep folder controls together
- Split controls between Interface and Chat Folders

### Which languages should Phase 3 support?

Support the 20 most common languages for the Philegram interface. Use total speakers as the working interpretation, including English, and verify the list during planning.

Options considered

- English and one named language
- English and several named languages
- Browser preference with manual override

### Which Themes and Chats controls should Phase 3 include?

Use the two themes screenshots as functional references for separate chat and channel bubble toggles, chat list style, wallpaper, message font size, color presets, creating themes from a preset, and disabled, system, automatic, and scheduled night modes. Philegram’s current palette remains the default.

Options considered

- Theme and reading controls
- Theme, reading, and layout preferences
- Reorganize existing controls

### Which Interface controls should be included?

Use the three Interface screenshots and choose suitable web controls. Prioritize GIF autoplay, chat previews, reduced motion, Send with Enter, file size units, separate photo and video tabs, and system fonts. Reuse existing working settings and show controls only when supported.

## Cross-device sync

### How should sync start on a new device?

Prefer automatic Personal folder sync after regular Telegram sign-in when account identity can be securely verified through that flow.

Options considered

- One-time confirmation per device
- Automatic after regular sign-in
- Explicit device linking

### What if regular sign-in cannot securely enable automatic sync?

Offer optional one-time Telegram confirmation as a fallback. Personal folders remain usable locally until enabled.

Options considered

- Optional one-time confirmation
- Keep local folders and defer sync
- Return for a decision

### What happens if two devices disagree on first sync?

Merge folders and assignments from both devices. Ask only where the same conversation has conflicting destinations.

Options considered

- Merge and ask for conflicting destinations
- Use first device and ask before replacing
- Choose one device’s organization

### How do edits work offline?

Allow offline folder and assignment edits and sync them when the device reconnects.

Options considered

- Allow offline edits and sync on reconnect
- Pause edits while offline

## Implementation discretion

Select the Interface controls that are suitable for the web client. Verify the language ranking and the feasible sync sign-in flow during planning.
