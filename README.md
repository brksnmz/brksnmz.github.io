# Burak Sonmez

[Academic website](https://brksnmz.github.io/) built with Jekyll and GitHub Pages. The layouts, fonts, portrait, cover images, CSS and JavaScript are local. There is no separate front-end build.

## Preview and check

Use Ruby 3.3 and Bundler in this directory. The site was tested with Ruby 3.3.8 and Bundler 2.5.22.

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1
```

Open [the homepage](http://127.0.0.1:4000/) or [research](http://127.0.0.1:4000/research/). Jekyll rebuilds when files change. Restart it after editing `_config.yml`.

To check a clean production build locally, stop the preview with Control-C and run

```sh
JEKYLL_ENV=production bundle exec jekyll build --safe
bundle exec ruby _tests/check.rb
```

The check covers the existing pages, local links, anchors, images, disclosure targets, year order and article titles. It also checks each rendered abstract against its entry in the publication list.

## Edit content

- `index.markdown` holds the complete biography. Edit the position, affiliation, social accounts and CV path in `_config.yml`.
- `02_research.markdown` contains work in progress, book chapters and reports. Keep the heading text stable to preserve existing links.
- `03_teaching.markdown` holds the course lists in its YAML front matter. Use `current` for featured courses and group `previous` by institution. Keep existing IDs stable for incoming links. The filter uses the level or course type from each entry.
- `04_workshops.markdown` holds the Sociological Science Accelerator overview.
- `_layouts` and `_includes` contain the shared site and article templates. Styles live in `_sass`. The seven-layer Canvas animation is in `assets/js/landscape.js`.

## Add a journal article

1. Copy an object in [the publication list](_data/publications.json). Give it a unique lowercase `id` using letters, digits and hyphens. The ID becomes its permanent anchor, such as `/research/#migration`.
2. Replace the year, title, authors, journal, issue and DOI. Use the bare DOI without the URL prefix. Spell the author's name exactly as in `site.title` for emphasis. The `issue` text includes the year. Jekyll sorts years automatically and keeps the file order within each year, so place newer papers first.
3. Edit `links` as pairs of label and URL. Use paths such as `/assets/paper.pdf` for files hosted here. Add an authorised cover to `assets/images/journals/` and enter its filename and pixel dimensions in `cover`. Omit `cover` for a text wordmark.
4. Paste the exact published abstract as plain text in `abstract`, without the heading. The PNAS letter uses the author's supplied text.
5. Build, run the check above and inspect the article at narrow and wide widths. All years appear on the page, and the first abstract opens automatically.

## Artwork and sources

The course illustrations in `assets/images/teaching/` are original SVG sketches. The network and regression plot are illustrative. Course resources come from [Computational Social Science](https://brksnmz.github.io/SOCS0100/), [ReadingLists@UCL](https://ucl.rl.talis.com/modules/socs0105.html) and [RECSM](https://brksnmz.github.io/recsm/).

The portrait, ink landscape and eight journal images come from the supplied design. The hills are illustrative. Some thumbnails are representative artwork. The covers identify publications from Oxford University Press, Springer Nature and Sage. PLOS ONE uses its supplied wordmark. The [PNAS profile](https://www.youtube.com/channel/UCYjvFEQMgH6ou8fSYfiOKCw) provides the matching square PNAS wordmark. Check permission for public display of the artwork before deployment.

Newsreader is from [Google Fonts](https://fonts.google.com/specimen/Newsreader) and DM Sans from [Fontsource](https://fontsource.org/fonts/dm-sans). Their SIL Open Font Licenses are in `assets/fonts/`.
