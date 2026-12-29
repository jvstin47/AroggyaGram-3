# AroggyaGram 3 Static Website

Self-contained static website for **AroggyaGram 3: Intelligent Community Health-Response Network**, hosted on GitHub Pages at:

`https://jvstin47.github.io/AroggyaGram-3/`

This folder is completely independent of the parent Vite + Capacitor Android app and `pitch-deck-web/`.

## Local Preview

```bash
python3 -m http.server 4180 --directory website
```

Open `http://localhost:4180` in your browser. All links use relative paths (`./` and `../`), so everything works identically both locally and under `/AroggyaGram-3/`.

## How to Add New Achievements (30 Seconds)

1. Drop your event photos or certificates into `website/assets/achievements/` (for example, `beachhack-stage.jpg`).
2. Open `website/achievements/achievements-data.js` and add or uncomment an entry in the `ACHIEVEMENTS` array:

```js
{
  id: 'my-event-2027',
  title: 'Project Title',
  event: 'Event Name',
  date: 'January 2027',
  location: 'Kochi, Kerala',
  placement: 'Finalist / Winner',
  summary: 'Short factual description of what you built and demonstrated.',
  images: [
    { src: '../assets/achievements/beachhack-stage.jpg', caption: 'Stage demo' }
  ],
  links: [
    { label: 'Repository', url: 'https://github.com/jvstin47/AroggyaGram-3' }
  ],
  tags: ['Gemini AI', 'Android']
}
```

3. Commit and push to `main`. `.github/workflows/pages.yml` automatically deploys `website/` to GitHub Pages.
