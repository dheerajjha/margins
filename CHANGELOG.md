# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Resume reading.** Your browser remembers the last file opened in each
  folder. A link or an explicit file on the command line still opens the
  file you asked for (#4).

## [0.5.0] - 2026-10-31

### Added

- **Obsidian highlights.** `==text==` renders as a highlight in the light and
  dark themes, and formatting inside it, such as bold, still works. As in
  Obsidian, it needs text right inside both markers, so `a == b` stays plain,
  and code spans keep their equals signs (#18, #26, from @jay23606).

## [0.4.0] - 2026-10-30

### Added

- **GitHub alerts and Obsidian callouts render as callouts.** `> [!NOTE]`,
  `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` and `> [!CAUTION]` get a title
  and their own colours in the light and dark themes, and Obsidian's custom
  titles (`> [!tip] Before you start`) work too. Links, inline code and
  wikilinks inside a callout keep working. Before, the quote showed the raw
  `[!NOTE]` marker (#17, #22, from @jay23606).

### Security

- DOMPurify 3.4.17 (#23). It fixes GHSA-cg2g-xh64-v4q7, a `SAFE_FOR_TEMPLATES`
  bypass. margins doesn't use that option, and its `^3.4.16` range already let a
  fresh install pick up the fix.

## [0.3.0] - 2026-10-21

### Fixed

- **Front matter is shown, not rendered.** A note that opened with YAML front
  matter (Obsidian properties, Jekyll, Hugo) showed it as a horizontal rule
  and a heading, and the YAML became the first entry in the outline. It now
  sits above the note in a collapsed block, as plain text. The block may close
  with `---` or `...`, and Windows line endings work too. A `---` further
  down is still a horizontal rule (#16, #20, from @wized2).

### Added

- margins installs as a plugin in Claude Code, Codex CLI, Cursor and Copilot
  CLI, and as a skill everywhere else (`npx skills add dheerajjha/margins`), so
  an agent can open the plan or docs it wrote in margins for you. Nothing in
  the npm package changes; the plugin is installed from this repository.
- Chinese and Japanese READMEs.

## [0.2.0] - 2026-10-06

### Added

- **The file tree and the outline can be resized.** Drag the edge between
  either panel and the page, or focus the edge and use the arrow keys (Shift
  for bigger steps). Double-click it to reset. The widths are remembered by
  the browser, clamped so the page always keeps at least 360px, and the
  narrow-screen layouts are unaffected.

## [0.1.1] - 2026-09-26

The first release published from GitHub Actions rather than by hand.

### Changed

- The package carries npm provenance: its npm page links it to the commit and
  the workflow run that built it. 0.1.0 was published by hand and has none.

### Fixed

- The npm page's repository, homepage and issue links name
  `dheerajjha/margins`. 0.1.0's pointed at `dheerajjha/inkd`, the name the
  project had for a day, and worked only through GitHub's redirect.

## [0.1.0] - 2026-09-26

The first release.

### Added

- `margins [path]` opens a folder of markdown in the browser: a file tree,
  rendered GitHub-flavoured markdown, and the file's outline.
- Links followed the way GitHub reads them and the way Obsidian does:
  relative paths with heading anchors, and `[[wikilinks]]` with headings,
  aliases and image embeds, resolved by name.
- Backlinks: every note lists the notes that link to it.
- Editing with a live preview, and saving that refuses to overwrite a file
  changed on disk since it was opened — by content hash, not timestamp.
- New notes from the sidebar, or by clicking a link to one that does not exist.
- Open a file by name (`Ctrl/Cmd+P`) and search every file
  (`Ctrl/Cmd+Shift+F`).
- The open file follows changes made by other programs.
- A folder link shows the folder and its README, as GitHub does.
- Light and dark themes, following the system.
- Stops when its last tab closes; a reload or a second tab keeps it running.
- Safety for folders you did not write: sanitised rendering under a strict
  Content-Security-Policy, confinement to the folder including through
  symlinks, `.git` and `node_modules` never opened, and refusal of requests
  from other websites or other host names.

[Unreleased]: https://github.com/dheerajjha/margins/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/dheerajjha/margins/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/dheerajjha/margins/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/dheerajjha/margins/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/dheerajjha/margins/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/dheerajjha/margins/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/dheerajjha/margins/releases/tag/v0.1.0
