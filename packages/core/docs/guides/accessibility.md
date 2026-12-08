---
title: Accessibility
description: What Izzy UI does for accessibility, and what is left to you.
---

Accessibility is built in, not added later. Every component is tested with [axe-core](https://github.com/dequelabs/axe-core) in light and dark mode, and the interactive elements follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/).

## What you get

- **Semantic HTML first.** Buttons are `<button>`, links are `<a>`, switches are checkboxes with `role="switch"`, accordions use `<details>`, dialogs use `<dialog>`. They work with the keyboard and assistive technology even before the script loads.
- **Keyboard support** following the APG patterns: arrow keys, Home and End, typeahead in menus, Escape to close, focus returned to the element that opened a menu or a dialog.
- **Labels and descriptions wired for you.** Form controls link `label`, `hint` and `error` with `for`, `aria-describedby` and `aria-invalid`. Required fields have a visual `*` hidden from screen readers, and the native `required` attribute.
- **Announcements.** Toasts are read by screen readers through a live region, danger toasts as alerts. Copy buttons announce "Copied".
- **Visible focus.** A 3px brand-coloured ring on `:focus-visible`, so it shows for keyboard users and not on mouse clicks.
- **Contrast.** Text and fills meet WCAG AA (4.5:1) in both themes, including the coloured `-text` and `-solid` tokens.
- **Reduced motion.** Animations and transitions stop when the system asks for reduced motion.

## What is left to you

- **Name icon-only buttons.** A button with only an icon needs an accessible name:

  ```edge
  @!ui.button({ iconOnly: true, iconStart: 'lucide:trash-2', 'aria-label': 'Delete file' })
  ```

- **Give groups a label.** Menus, tab lists, button rows and input groups take a `label` prop. Use it when the visible text does not describe the group.
- **Use heading levels in order.** [Heading](/docs/components/heading) separates the semantic `level` from the visual `size`, so you can keep a correct outline without changing the design.
- **Write useful errors.** "Enter an email like name@example.com" helps more than "Invalid".
- **Check your own colours.** When you [change the theme](/docs/theming#changing-the-theme), check the contrast of the new colours.

## Translations

Every text the components show can be changed: templates take props such as `closeLabel` or `previousLabel`, and elements take `label-*` attributes. See [Client API](/docs/client-api#translating-the-built-in-texts).
