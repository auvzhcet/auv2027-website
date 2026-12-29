# AUV-ZHCET website

![SEA 6.0 on a beach as a wave runs around it](assets/brand/share.jpg)

The website of MTS AUV-ZHCET, the underwater robotics club of Zakir Husain College of Engineering and Technology, Aligarh Muslim University. It holds the club's vehicles, the AMU ROVc challenge, events, the team, the members' handbook and an archive back to 2012.

**Live: https://auv-zhcet.vercel.app**

It is plain HTML, CSS and JavaScript, put together by one small build script. There is no framework to learn.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer, and Git.

```
git clone https://github.com/TabishShahMohsin/auv2027-website.git
cd auv2027-website
npm install
npm run dev
```

Then open **http://localhost:4000**. After you change a file, stop it with Ctrl + C and run `npm run dev` again.

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds the site, then serves it at http://localhost:4000 |
| `npm run build` | Only builds it, into `dist/` |

The build stops with an error if a link leads nowhere or a picture is missing.

**To try the forms**, set `applications.open` and `challenge.open` to `true` in `content/site.json`, and start it with a key of your own so you can read what was sent at http://localhost:4000/desk:

```
ORGANISER_KEY=any-12-characters-or-more npm run dev
```

On Windows PowerShell, run `$env:ORGANISER_KEY="any-12-characters-or-more"` first, then `npm run dev`. Entries sent this way stay on your computer, in `.entries/`. Set both switches back to `false` before you push.

## What is where

| Folder | What is in it |
| --- | --- |
| `content/` | All the words, names, dates and numbers. Most changes happen here |
| `assets/` | Photos, films, 3D renders, documents |
| `css/site.css` | How it looks |
| `js/` | What moves: one file for each page, plus the opening |
| `build.mjs`, `lib/` | The build: turns the content into pages |
| `api/` | Two small server functions: `entry.js` takes a form, `desk.js` lets the organisers read them |
| `tools/` | Scripts that prepare photos and portraits, and the Blender scenes |

## Change something

Everything you read on the site is in `content/`. Edit the file, push, done.

| To change | Edit |
|---|---|
| Open or close applications or AMU ROVc registration, email, address, social links | `site.json` |
| Vehicles, specifications, projects | `vehicles.json` |
| AMU ROVc rules, scoring, winners, questions | `challenge.json` |
| Events and workshops | `events.json` |
| Leads, faculty, past leads, alumni | `team.json` |
| How to join, team descriptions, supporters | `join.json` |
| The archive: films, posters, documents, press | `archive.json`, pictures in `assets/archive/` |
| Questions on the registration and application forms | `forms.json` |
| Handbook pages | `handbook/*.md`, listed in `handbook.json` |

**Opening applications or registration:** in `site.json`, set `applications.open` or `challenge.open` to `true`, add a `deadline` if there is one, and deploy. The form starts taking entries and every page that mentions it changes. While it is `false` the server refuses entries, and people can only prepare a draft on their own device. To use a Google Form instead, paste its link into `form`.

**News for teams:** add lines to `updates` in `challenge.json`. They appear at the top of the challenge page.

## Read the entries

Registrations, applications and the "tell me when it opens" list are at `/desk`. It is not linked from anywhere and asks for the organisers' key.

1. In Vercel, open the project, then Settings, Environment Variables.
2. Add `ORGANISER_KEY` with a long password of your own, at least 12 characters. Tick Sensitive.
3. Deploy again. Change the value there whenever the leads change.

From the desk you can search, open, delete, and download each list as a spreadsheet. The entries themselves are in a private Vercel Blob store called `auv-zhcet-entries`. Its key, `BLOB_READ_WRITE_TOKEN`, is already set in the project.

The site does not send emails by itself. When you open registration, download the waiting list from the desk and write to them.

## Add a person

1. Add them to `team.json`.
2. Put their portrait in `assets/people/` as `first-last.webp`, 640 × 800, on black.

`tools/portrait.py photo.jpg "First Last"` makes that file from an ordinary photo: it cuts out the background and gives the picture the same quiet colours as the rest.

## Add a photo

`tools/photo.py photo.jpg name` gives it the same quiet colours as the other pictures and saves it as `assets/photo/name.webp`. Use `"photo": "name"` in the content file.

## Put it online

The site is made for [Vercel](https://vercel.com), and `vercel.json` already holds the settings.

1. In Vercel, choose Add New, Project, and import this repository. Leave every setting as it is and deploy. Each push to `main` then updates the site.
2. For the forms, open Storage in the project, create a **private Blob store** and connect it. Vercel adds its key, `BLOB_READ_WRITE_TOKEN`, by itself.
3. In Settings, Environment Variables, add `ORGANISER_KEY` with a long password of your own, at least 12 characters.
4. Deploy once more so that both take effect.
5. If the address changes, put the new one in `url` in `content/site.json`.

Search engines are asked not to list the site yet. When the club is ready, delete the `X-Robots-Tag` entry in `vercel.json`.

The old addresses (`/leadership`, `/recruitment` and so on) lead to the new pages. Any static host can serve `dist/` too, but then the forms don't work.

## The opening and the film

The opening is not a video. SEA 6.0 was rendered once in Blender, lying on real sand, with eight groups of lamps kept apart. The browser adds the eight pictures together, so the light can follow the cursor, and runs the sea on top.

| File | What it does |
| --- | --- |
| `js/open.js` | Places the picture, moves the lamps, then hands over to the film as you scroll |
| `js/flow.js` | The water: a flow simulation (shallow water equations) on a grid of up to 448 × 448 cells, on the graphics chip |
| `js/water.js` | Draws it: what shows through the water, what is mirrored, where foam floats, how wet the sand is |
| `assets/open/*-x, -l, -m.webp` | The eight lamp pictures, in three sizes. `open.json` says how bright each one is |
| `assets/open/beach-bed.webp` | The ground as the water feels it: sand, the bottom plate as a low step, the hull as walls |
| `assets/open/beach-map, -light, -mirror.webp` | Where the hull is, how each lamp lights the ground, and the vehicle as wet sand mirrors it |

To change the waves, edit `waves()` in `js/flow.js` (how often, how high, how bent), or `SWL` for the level of the sea. The water needs WebGL 2 with float buffers. A device without them gets the same beach without the sea moving in, one without WebGL gets a picture, and so does anyone who asked their device for less motion.

`assets/film/apart.mp4` is the vehicle coming apart, 100 frames. Where it rests, `rest-apart.webp` and `rest-tray.webp` (3840 px) take over. `apart.json` holds where each label sits in every frame.

`tools/blender/` builds all of it from code. You only need it to change the vehicle, the sand or the light. Use Python 3.13 and `pip install bpy pyoidn OpenEXR opencv-python pillow`, then run these inside that folder. The times are for two processor cores:

```
mkdir -p beach
python art.py                                              # circuit boards and labels
python shore.py hero 3840 36 beach/hero.exr                # the vehicle on the sand, about an hour
python shore.py light 960 96 beach/light.exr               # the light on the ground
WZ=-.90 python shore.py mirror 1600 96 beach/mirror.exr    # the reflection
python hits.py && python encode_shore.py beach/hero.exr
python bed.py && python encode_bed.py                      # the ground for the water: run it again whenever ground.py changes

python film.py labels 960 1 && python film.py fr 1920 14 && python encode_film.py fr
python film.py big 3840 44 66,99,0                         # the pictures for the rests
```

`ground.py` holds the sand: its slope, drifts, hollows and footprints. The shape of the vehicle follows the team's CAD screenshots and photos, by eye. The lettering on the parts is drawn, not copied from the makers.

`assets/water/dive.mp4` is cut from the club's own pool tests of January 2026. It has no sound.
