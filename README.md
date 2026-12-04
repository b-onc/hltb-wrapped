# HLTB Wrapped

**Your HowLongToBeat year in review, Spotify Wrapped-style.** Drop in the CSV export of your [HowLongToBeat](https://howlongtobeat.com) game list and get a full breakdown of your gaming year, plus a tap-through story you can save as a video or as images to share.

Everything runs in your browser. Your file is never uploaded anywhere.

**[▶ Try it live](https://b-onc.github.io/hltb-wrapped/)** · no account needed, and there’s sample data if you don’t have an export handy.

![Six slides from a HLTB Wrapped story: the year, hours played, games per month, the biggest game, the backlog and the summary card](docs/story-slides.png)

## What you get

**A year-in-review page** with:

- Games finished, hours logged, hours and days per game, and your player type
- Month by month: games and hours per month, your longest dry spell, and how the year compares with the last one
- Records: biggest time sink, quickest finish, slowest start-to-finish, fastest finish, hottest streak and highest score
- A sortable table of every game you finished that year
- Where you played: hours by platform and how you got your games (Steam, physical and so on)
- What you thought: your scores, and the review notes you wrote on HowLongToBeat
- Games you retired, your backlog by platform, the games waiting longest, and how many years the backlog would take at your current pace
- Year over year, all-time records and your highest scores ever

**A story** of about 13 slides you can tap through, like Spotify Wrapped.

**Export** the story as:

- a **1080 × 1920 video** (MP4 in Chrome, Edge and Safari; WebM in Firefox), about a minute long
- **PNG images** of every slide, as one .zip or one at a time

![The year-in-review page](docs/report.png)

## How to use it

1. Sign in at [howlongtobeat.com](https://howlongtobeat.com).
2. Open your profile’s **Options** and export your game list as a CSV. The file is named something like `HLTB_Games_2026-12-04.csv`.
3. Open HLTB Wrapped and drop the file in.
4. Pick a year in the top bar, scroll through the page, and press **Watch story**.

For the best results, fill in start and completion dates on HowLongToBeat. A game only counts toward a year if it’s marked completed and has a completion date in that year.

![The landing page, with steps for getting your HowLongToBeat export and a drop zone for the CSV](docs/landing.png)

## Privacy

- The CSV is read with JavaScript in your browser. There’s no server, no analytics and no tracking.
- The file is remembered in your browser’s local storage so the page can show your report next time. **Forget my file** at the bottom of the page deletes it. Use it on shared computers, since the file includes any review notes you wrote.
- The page loads nothing from other sites. The font and the zip library are served from this repository, and a Content Security Policy blocks every other origin.

## How the numbers are worked out

| Stat | How it’s calculated |
| --- | --- |
| Games finished in a year | Marked **Completed**, with a **Completion Date** in that year |
| Hours for a game | The largest time you logged for it: Main Story, Main + Sides, Completionist, Speed Any%, Speed 100% or Progress |
| Days taken | Completion date minus start date (needs both) |
| Hottest streak | Most games finished within any 7-day window (3 or more) |
| Retired that year | Marked **Retired**, and added or last updated in that year |
| Backlog | Everything currently marked **Backlog** |
| Player type | Binge Finisher (4+ in a week), Epic Wanderer (30h+ average), Bite-Size Connoisseur (under 8h average), Platform Nomad (4+ platforms) or Steady Adventurer |

Games with no logged time count toward the number of games finished, but not toward hours.

## Run it locally

There’s no build step and no dependencies to install. Serve the folder with any static web server:

```sh
git clone https://github.com/b-onc/hltb-wrapped.git
cd hltb-wrapped
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` straight from your file system mostly works too, but the sample-data button needs a web server.

## Host your own copy

It’s a static site, so any static host works. On GitHub Pages:

1. Fork this repository.
2. In your fork, go to **Settings → Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.
3. After a minute or two, your copy is live at `https://<your-username>.github.io/hltb-wrapped/`.

Link previews on social media need an absolute image URL, so change `og:image` in `index.html` to point at `docs/preview.png` on your own site.

## Project layout

```
index.html                 the page
assets/app.js              parsing, stats, report, story renderer and export
assets/app.css             styles (light and dark mode)
assets/jszip.min.js        JSZip 3.10.1, for the slides .zip
assets/fonts/              Bricolage Grotesque (variable, SIL OFL)
example/                   a sample HowLongToBeat export with made-up data
docs/                      images for this README
```

The story is drawn on a `<canvas>` at 1080 × 1920, so the same renderer powers the on-screen player, the PNG export and the video. The video is recorded in real time with `MediaRecorder`, so keep the tab in front while it records.

## Browser support

The report and story work in any current browser. Video export needs `MediaRecorder` and `canvas.captureStream()`, which are available in current Chrome, Edge, Firefox and Safari. If video isn’t available, the image export still works.

## Related projects

- [Vinfall/hltb](https://github.com/Vinfall/hltb): Python scripts that turn a HowLongToBeat CSV export into charts and a bar chart race
- HowLongToBeat’s own Year in Review, which covers site-wide trends rather than your personal stats
- [TrueAchievements’ My Year on Xbox](https://www.trueachievements.com/): an animated yearly recap for Xbox players, built from achievement data

## Credits and license

- Code: [MIT](LICENSE)
- [JSZip](https://stuk.github.io/jszip/) by Stuart Knightley, MIT or GPLv3
- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) by Mathieu Triay, [SIL Open Font License 1.1](assets/fonts/OFL.txt)

HLTB Wrapped is a fan project. It isn’t affiliated with or endorsed by HowLongToBeat or IGN Entertainment. HowLongToBeat is a trademark of its owners.
