# robinedev.github.io

My personal site and blog. Static, built by GitHub Pages with Jekyll.

Live at **https://robinedev.io**

## Dependencies

None, on purpose.

- no gem theme, no Jekyll plugins
- no CSS or JS frameworks, no bundler, no build step
- no webfonts, system font stacks only
- no analytics, no trackers, no third party images

The one external component is [utterances](https://utteranc.es), which
backs comments onto this repo's GitHub issues. It loads only when a
reader asks for it, so a page nobody comments on makes no third party
request at all. Delete `_includes/comments.html` and the two lines that
include it to remove it entirely.

## Zero Touch Tactics

The small IT strategy game on the home page, the Featured page, and
`/doc/projects/zero-touch-tactics/`. Its own repo,
**[robinedev/zero-touch-tactics](https://github.com/robinedev/zero-touch-tactics)**,
has the full write-up and the feedback form. This site carries a copy
of the game in `assets/js/tactics.js` and `_includes/zero-touch-tactics.html`,
with its styles under "Zero Touch Tactics" in `assets/css/main.css`.

## Layout

```text
.
├── _config.yml          site settings, bio, "currently" block
├── _data/
│   ├── nav.yml          sidebar nav
│   ├── projects.yml     home page project cards
│   └── featured.yml     writing listed on the Featured page
├── _includes/
│   ├── zero-touch-tactics.html   the game's markup, included where it's embedded
│   └── comments.html, diagram-workflow.html
├── _layouts/            default (sidebar shell), page, post
├── _posts/              YYYY-MM-DD-slug.md
├── assets/
│   ├── css/main.css     the whole theme, color tokens at the top
│   ├── js/main.js       day/night steep toggle, comment loader
│   ├── js/tactics.js    Zero Touch Tactics, commented top to bottom
│   ├── images/avatar.png
│   └── favicon.svg
├── doc/                 content pages
│   └── projects/zero-touch-tactics.html   the game's project page
├── index.html
└── 404.html
```

## Common edits

**Add a post.** Drop `_posts/YYYY-MM-DD-slug.md` in with front matter
(`layout: post`, `title`, `description`, `date`, `tags`). The field
notes page and the home page pick it up on their own.

**Change the sidebar bio or the "currently" block.** Both live in
`_config.yml`.

**Add or rename a nav link.** Edit `_data/nav.yml`.

**Change the colors.** The two token blocks at the top of
`assets/css/main.css`, `[data-theme="day"]` and `[data-theme="night"]`.
Nothing below them hard-codes a color.

## Running it locally

GitHub Pages builds on push, so this is optional:

```bash
gem install bundler jekyll
jekyll serve --livereload
# http://127.0.0.1:4000
```

## Accessibility

Skip link, visible focus rings, `aria-current` on the active nav item,
real heading order, and `prefers-reduced-motion` respected.
