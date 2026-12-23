<p align="center">
  <img src="readme_assets/hero.png" width="1100" alt="Image Notes: drop in the photos, mark them up in the editor, export the PDF, or export a themed photo gallery">
</p>

<p align="center">
  <a href="#get-started"><img src="readme_assets/btn_get_started.png" width="172" alt="Get started"></a>&nbsp;
  <a href="#how-it-works"><img src="readme_assets/btn_how_it_works.png" width="184" alt="How it works"></a>&nbsp;
  <a href="#features"><img src="readme_assets/btn_features.png" width="152" alt="Features"></a>
</p>

# Image Notes

Image Notes turns a folder of photos and video clips into a report you can review and print. Drop a batch of images and videos into the builder, sort them into named sections, and click **Generate review HTML**. You get one standalone HTML file with every image (and video, up to a size limit) embedded. Anyone can open that file, click a card to add a caption, notes and markup, approve or disapprove each image (or many at once), step through a video frame by frame and comment on a frame, a range of frames, a clip or the whole video, and export it all to PDF. If you just want to show the photos, **Export photo gallery** makes a second kind of file instead: a themed gallery in your own colours, with no review tools.

There is nothing to install and no server. Everything runs in your browser, offline, and your photos are never uploaded.

## Get started

1. Download **`image_notes_builder.html`** and open it in Chrome, Edge, Firefox or Safari.
2. Drop in your images and videos, or click to choose them. A counter shows progress while they load. For each video a **Video settings** dialog opens so you can confirm the frame rate and check the detected cuts.
3. Put them in order, add sections, pick your image settings and give the report a title.
4. Click **Generate review HTML**. This downloads a single `.html` file with every image inside it. (Or click **Export photo gallery** for a plain themed gallery instead; see [Photo gallery export](#photo-gallery-export).)
5. Open that file to write notes, mark up and review the images, then click **Export to PDF**.

To see a finished result, open the samples in [`example/`](example/): a six-photo site visit with sections, markup and review status, plus the PDF it exported, and `video_review_example.html`, a short embedded video with three photos and a comment of each type, plus the PDF it exported (`video_review_example.pdf`).

## How it works

<p align="center">
  <img src="readme_assets/how_it_works.png" width="1100" alt="Three steps: build in the builder, review by clicking cards in the generated file, export the PDF">
</p>

#### 1. Build (the builder)
- Drop in a batch of images. Drag the tiles to change the order: the other tiles slide aside while you drag, so you can see the new order before you let go. The ← → buttons do the same thing.
- Select several tiles at once: **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) adds or removes one, and **Ctrl/⌘+A** selects everything. Drag any selected tile and the whole selection moves together, keeping its order. The ← → and ✕ buttons on a selected tile act on the whole selection. **Esc** or **Clear** deselects.
- Click **Add section** to group images under a name, such as "Exterior & roof" or "Site & grounds". Drag a section header to move it; the images that follow it belong to it.
- Choose numbering that runs straight through (1, 2, 3…) or restarts in each section (1.1, 1.2, 2.1…).
- Drop in a video (MP4 with H.264 and WebM play in every browser; MOV, ProRes and HEVC files are skipped unless your browser can decode them). The builder plays a short part of it to estimate the frame rate and scans it for hard cuts, then opens **Video settings**: confirm or correct the frame rate (23.976, 24, 25, 29.97, 30, 50, 59.94, 60 or a custom value), set the start timecode (defaults to 00:00:00:00), and check the clip list. The preview shows the video at its real aspect ratio with a **scrub bar** under it (a filmstrip of the timeline thumbnails): click or drag to move through the video, hover to see the timecode and frame, and click a white cut line to jump to that cut. Buttons step ±1 frame, ±1 s and previous/next cut; keys are **Space** play, **←/→** or **,/.** one frame, **Shift+←/→** one second, **↑/↓** previous/next cut (not while typing). Cuts are found by comparing frames, so dissolves, fades and very fast motion can be missed or produce false cuts: scrub to a frame and click **Add cut at this frame**, or remove a cut with its ✕. The clip under the playhead is highlighted; **Go** seeks to it. Turn detection off for a single continuous shot.
- **Downres / compress before processing** (optional). When you add a video the builder offers to shrink it first: pick a resolution (Original, 1080p, 720p, 540p or 360p by the short side, never upscaled) and a quality (High, Medium, Small), see the original and estimated sizes, and click **Compress**, or **Keep original**. Your last choice is remembered. Compressing runs *before* the frame-rate estimate, cut detection, timeline thumbnails and embedding, so everything downstream works on the smaller file. Every frame is kept one-to-one with the same timestamps (frames are re-encoded, not re-recorded), so frame numbers and timecodes in comments match the original. AAC audio is passed through untouched; other audio is re-encoded with the browser's encoder (AAC where the browser offers it, otherwise Opus), and if neither works the audio is dropped and the dialog says so. Output is an MP4 (H.264). You can compress again or go back to the original from **Video settings** → Size. Files over 300 MB get a compression suggestion so they can be embedded instead of referenced. The progress bar shows the frame being compressed and then **Finishing** while the encoder and the file are closed out. If nothing moves for 10 seconds the run stops with an error, the original file is kept, and the counts (read, decoded, encoded, muxed) are logged to the browser console, so it never hangs silently. Needs WebCodecs with H.264 encoding, which Chrome and Edge have; in other browsers the option is disabled with a note and the rest of the video workflow is unchanged.
- Videos up to **300 MB** are embedded in the review file. Bigger files are referenced instead (a "sidecar"): the review file plays the video from the same folder, so keep the two files together. If a compressed video ends up as a sidecar, download it from Video settings (named like `<name>_720p.mp4`); the review file references that name. You can also choose the sidecar option for smaller files to keep the HTML small.
- When you're ready, click **Generate review HTML** for the review file, or **Export photo gallery** for a themed gallery (see [Photo gallery export](#photo-gallery-export)). Until you've done one of these, an amber **Not generated yet** badge shows, and refreshing or closing the page asks you to confirm first, because the builder doesn't keep your images anywhere.

#### 2. Review (the generated file)
- Each image is a card showing its thumbnail (with any markup), number, caption, review status and the first lines of its notes. **Click a card** to open it in the editor.
- In the editor, give the image a caption and notes, click **Mark up** to draw on it, and click **Approve** or **Disapprove**. Everything you type shows on the card straight away. The header keeps a running count of approved, disapproved and still-to-review images.
- Use **←** and **→** (or the side buttons) to move between shots without leaving the editor; while you are typing, the arrows move the cursor instead. Click the image to see it full size. Press **Esc**, click **✕** or click outside the editor to close it.
- Use **View** in the header to switch between **List** (one card per row, thumbnail beside the text) and a **grid of 2, 3 or 4 columns**, so you can scan many photos at once. The file remembers your choice, and on narrow screens the grid uses fewer columns.
- Select several images with the checkbox on each card. **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) on a card adds it to the selection without opening it, and **Ctrl/⌘+A** or **Select all** selects everything. A bar then lets you **Approve**, **Disapprove** or **Clear status** for all of them at once. Press **Esc** to deselect.
- A video gets a player block instead of a single card: a clip list on the left, the picture with a **timecode · frame · seconds · clip** overlay, and a timeline of thumbnails underneath with white cut lines, a coloured dot for every comment and a bar for every range. Hover the timeline to see the frame (or the comment's marked-up still) before you click; scrub by dragging the playhead.
- Keys while the player is active: **Space** play/pause, **←/→** one frame, **Shift+←/→** one second, **J/K/L** shuttle, **↑/↓** previous or next cut, **[ / ]** previous or next comment, **I/O** set the In and Out points, **C** comment on this frame, **D** draw on/off, **Esc** closes the comment editor, then stops drawing, then clears In/Out.
- Video comments are made in the player itself, not in a pop-up. A **comment panel** to the right of the picture lists every comment with its timecode and status; the buttons at the top add a **Frame comment** (the current paused frame), a **Range comment** (from In to Out), a **Clip note** or a **Video note**. Click a comment to seek to it and read it: caption, full notes, status and timecode, with its markup over the video. Click **Edit** to change the caption, notes, **Approve** / **Disapprove**, **Draw** or **Delete**, and **Done** (or **Esc**) to close the editor again; only one comment is open for editing at a time, and a new comment opens in edit mode straight away. The comment at the current frame (or range) highlights by itself as you scrub. The clip list and the comment panel run the full height of the player and scroll on their own.
- Click **Draw** (or press **D**) and draw straight on the video with the pen, highlighter, arrow or box. Strokes go to the comment at this frame, or create a frame comment (a range comment when In/Out are set) if there is none. Markup is stored in video pixels, so it lines up at any window size, and the still for the cards and PDF is captured automatically when the comment is created.
- When you pause or scrub onto a commented frame, or anywhere inside a range, its markup is drawn over the video. While playing, markup shows for about half a second on its frame; untick **Show markup while playing** to hide it. Each comment is also a card under the player, grouped by clip, for overview, multi-select and bulk approve; clicking a card scrolls to the player, seeks to the frame and selects the comment. The **←/→** keys in the photo editor skip video comments.
- If the video was stored as a sidecar file and it isn't next to the HTML, the player shows a **Choose video file** button. When the HTML is opened straight from disk, the browser can play a sidecar video but won't let the page read its pixels, so the same button appears once before frame stills can be captured; choose the file and carry on.

#### 3. Export
- **Export to PDF** puts one image per page, with its caption, notes and any markup. Long notes continue onto the next page.
- For a video: first a contact sheet of **all** its comments in one continuous run, in order (video note, then each clip's note and commented frames, flowing onto the next page only when one is full); every cell shows the clip name, timecode and frame (or range), the still with markup and a border in the status colour, the caption and the notes. Then one page per comment with the still, video name, clip, timecode and frame number, notes and status.
- The date and time of the export (your local time) are printed in the first page header and in every page footer, and set as the PDF's creation date.
- You can choose Letter or A4, portrait or landscape, a title page for each section, and whether to leave disapproved images out.

Just want to share the photos? Skip review and use [Photo gallery export](#photo-gallery-export) from the builder.

## Features

<p align="center">
  <img src="readme_assets/features.png" width="1100" alt="Named sections, click-to-edit cards, markup, approve or disapprove, grid view, bulk review, save into the file, photo gallery export, compress and convert">
</p>

| Feature | Where | What it does |
|---|---|---|
| Named sections | Builder | Group images under headings that appear in the generated file and the PDF |
| Live drag preview | Builder | Reorder images and sections with a live preview |
| Multi-select | Builder | Shift-click or Ctrl/⌘-click several tiles, then drag or move them together |
| Compress & convert | Builder | JPEG, WebP or PNG, a quality setting and a max size, with a size estimate |
| Downres / compress | Builder | Optional shrink before processing: 1080p/720p/540p/360p, High/Medium/Small, size estimate, every frame kept, audio kept; Chrome/Edge |
| Video settings | Builder | Letterboxed preview with a filmstrip scrub bar, playhead and clickable cut lines; frame-rate estimate you confirm, editable start timecode, automatic cut detection with manual add/remove, embed (up to 300 MB) or sidecar |
| Click-to-edit cards | Generated file | Each image is a simple card; click it to open the editor with caption, notes, markup and review buttons |
| Arrow-key navigation | Generated file | **←** / **→** move between shots in the editor (not while typing); **Esc** closes it |
| Notes & captions | Generated file | A caption and a notes box for each image, previewed on its card |
| Markup | Generated file | Pen, highlighter, arrow and box, in 6 colours and 3 sizes, with undo and redo |
| Approve / disapprove | Generated file | Disapproved images are greyed out, and the status is shown in the PDF |
| Bulk review | Generated file | Select several images (Shift / Ctrl-click) and approve or disapprove them together |
| Grid view | Generated file | List view, or a grid of 2, 3 or 4 columns |
| Video player | Generated file | Frame-accurate stepping with a timecode/frame overlay, clip list, thumbnail timeline with cut lines, comment markers and hover preview |
| Video comments | Generated file | Made in the player: a comment panel beside the picture, drawing straight over the video, markup shown while scrubbing, frame and range comments, clip and video notes; each also a card that seeks and selects when clicked |
| Save notes into file | Generated file | Saves your notes, markup and review status back into the same HTML file (Chrome/Edge), or downloads an updated copy in other browsers |
| Allow-editing bar | Generated file | On open in Chrome/Edge, one click grants permission to save straight into the file |
| Unsaved-changes warning | Generated file and builder | A badge shows work that isn't in a file yet, and refreshing or closing the page asks first |
| Export to PDF | Generated file | One image per page, with optional section title pages; for videos one continuous contact sheet of all comments and a page per comment; the export date and time is on every page |
| Photo gallery export | Builder | A second, themed standalone gallery file with a lightbox and no review features |

### Image settings

| Setting | Options | Default |
|---|---|---|
| Format | JPEG, WebP, PNG (lossless) | JPEG |
| Quality | 40–100% | 82% |
| Max size (longest side) | 1200, 1600, 2000, 2560, 3200 px or original | 2000 px |
| Numbering | Continuous, or restart in each section | Continuous |

Images are compressed when you click **Generate review HTML** or **Export photo gallery**, and your original files are not changed. The builder estimates how big the generated file will be before you generate it. In the sample, six photos totalling 6.2 MB came out as a 2.3 MB file using WebP at 75% and 1600 px. The PDF export always converts images to JPEG, so WebP and PNG files print correctly too. If your browser can't save WebP images, that option is turned off.

## Saving your work

- **Auto-save:** notes, markup, review status and section names are saved in the browser as you type. If you reopen the same file in the same browser, they come back.
- **Save notes into file** (or **Ctrl/⌘+S**) writes everything back into the HTML file itself. Do this before sending the file to someone, because auto-saved changes only live in your browser.
- **Unsaved changes (review file):** while there are changes that aren't in the file yet, an amber **Unsaved changes** badge shows in the header, and refreshing or closing the tab asks you to confirm before leaving. Saving into the file (or downloading the updated copy) clears it; **Save a copy…** doesn't, because the file you have open still lacks the changes.
- **Not generated yet (builder):** once images are added, an amber **Not generated yet** badge shows, and refreshing or closing the page asks first, until you click **Generate review HTML** or export a gallery. It comes back if you change anything afterwards.
  - **Chrome and Edge:** when the file opens, a yellow bar offers **Allow editing**.
    - The first time, it opens a Save dialog on the file's own name: choose the same file and click **Replace**.
    - On later opens, it shows the browser's own prompt. Choose **Allow on every visit** and the bar should stop appearing, with **Save** (or Ctrl/⌘+S) writing straight into the file.
    - **Not now** hides the bar; the Save button still asks when needed. **Save a copy…** writes to a different file instead.
  - **Firefox and Safari:** browsers there can't write to files on disk, so the button downloads an updated copy that you can use in place of the old one.
- Once the file is generated, the images and their order are fixed. The generated file has no drag-and-drop, so reviewers can't rearrange the report by accident.

## Photo gallery export

Next to **Generate review HTML** there is a second export, **Export photo gallery**. It makes a plain, standalone HTML gallery of the same images, with no notes, markup, approval or PDF features. Before exporting you pick the look:

- **Theme colours:** background, card, text and accent, each with a colour picker and a hex field. Presets (Light, Dark, Warm paper, Slate, Forest, Mono) fill the pickers in one click, and a warning appears if the text colour is hard to read on the background.
- **Live preview** of the gallery using your uploaded thumbnails, updating as you change colours or options.
- **Options:** gallery title (defaults to the document title), grid columns (auto, 2, 3 or 4), filenames as captions on/off, and section headings on/off using the builder's sections and numbering.
- **Export** downloads `<title>_gallery.html`. The images are compressed with the same format, quality and max size settings as the review file, and the same size estimate is shown. Your last theme and options are remembered in the browser.

The gallery file has a title header, optional section headings with jump links, a responsive grid, and a full-screen lightbox: click an image, then use the arrows, ← / → / Home / End, or swipe; Esc, ✕ or clicking the backdrop closes it. There is no drag-and-drop and nothing to edit, so it's safe to send as-is. A sample is in [`example/14_Harbor_Lane_gallery.html`](example/14_Harbor_Lane_gallery.html).

## Limits

- Markup can't be moved or edited after it's drawn. Use undo or clear instead.
- In the PDF, markup is part of the image and can't be edited.
- Drag-and-drop reordering in the builder needs a mouse or trackpad. On touch screens, use the ← → buttons.
- The leave-page warning is the browser's own "Leave site?" box; its wording can't be changed.
- Large batches at original size make large files. Use the max size and quality settings to keep them easy to share.
- Video: frame stepping relies on the browser's decoder and the frame rate you confirmed. Variable-frame-rate recordings (many phones) can be off by a frame. Frame accuracy was checked in Chrome; Firefox and Safari were not checked. Unless you compress it first, the video is embedded as-is, so a 300 MB embedded video makes a review file of about 400 MB; compress it, or use the sidecar option when the file does not need to travel alone.
- Video compression was checked in Chrome (Playwright Chromium) with 25 fps, 29.97 fps, MP4 and WebM sources up to 330 MB, 4293 frames (2:52), B-frames, edit lists, audio longer or shorter than the video, and no audio. Firefox and Safari were not checked; HEVC sources were not checked (they compress only if the browser can decode them). Very long files take a while: expect roughly real time or faster at 720p on a recent laptop. Chrome has no AAC encoder, so non-AAC audio is re-encoded to Opus inside the MP4, which Chrome and Edge play.
- Cut detection finds hard cuts only. Dissolves, fades and fast motion can be missed or produce false cuts; fix them in Video settings before generating.

## Sample photos

The screenshots and the sample report use public-domain photos from Wikimedia Commons:

| File | Subject | Author | Licence |
|---|---|---|---|
| site01.jpg | [House exterior](https://commons.wikimedia.org/wiki/File:Blinn_House_Exterior_2025.jpg) | Blervis | CC0 1.0 |
| site02.jpg | [Timber frame under construction](https://commons.wikimedia.org/wiki/File:Plimoth_Patuxet_Construction_2025_March_27.jpg) | Rinbro | CC0 1.0 |
| site03.jpg | [Kitchen interior](https://commons.wikimedia.org/wiki/File:Blue_white_kitchen_interior_(Unsplash).jpg) | NeONBRAND | CC0 1.0 |
| site04.jpg | [Roof repair](https://commons.wikimedia.org/wiki/File:FEMA_-_44364_-_Roof_repair_workers_in_Oklahoma.jpg) | Win Henderson (FEMA) | Public domain (US government) |
| site05.jpg | [Cracked asphalt](https://commons.wikimedia.org/wiki/File:Cracked_asphalt_after_rain_at_blue_hour.jpg) | W.carter | CC0 1.0 |
| site06.jpg | [Garden pond and flagstone path](https://commons.wikimedia.org/wiki/File:Backyard_Garden_Pond_Surrounded_by_Flagstone_Walkway.jpg) | Wiki.cullin | CC0 1.0 |

Full credits are in [`cc0_photos/CREDITS.txt`](cc0_photos/CREDITS.txt).

## Repository layout

```
image_notes_builder.html     the builder (the only file you need); built from src/ by build.js
build.js                     assembles image_notes_builder.html from the parts in src/ (run: node build.js)
src/                         the source, one file per part:
  builder.html                 builder page markup and CSS
  builder-core.js              builder state, selection, settings, size estimate
  builder-upload.js            drop zone, file picker, image decoding
  builder-tiles.js             tiles, numbering, sections, drag-reorder, unsaved warning
  builder-video.js             video probe, frame-rate estimate, cut detection, Video settings dialog
  builder-compress.js          downres / compress before processing (WebCodecs, mp4box.js, mp4-muxer)
  builder-generate.js          encoding and writing the review file
  builder-gallery.js           the photo gallery export dialog
  viewer.html                  review file markup and CSS
  viewer-core.js               review file data, header, start-up
  viewer-cards.js              cards, list and grid views, multi-select
  viewer-editor.js             the editor modal and lightbox
  viewer-markup.js             the draw-over tool (pen, highlighter, arrow, box)
  viewer-video.js              the video player, timeline, comments
  viewer-save.js               autosave, Save notes into file, Allow-editing bar
  viewer-pdf.js                Export to PDF
  gallery.html                 the photo gallery template
  vendor/jspdf.umd.min.js      jsPDF, inlined into the review file
  vendor/mp4box.all.min.js     mp4box.js, MP4 demuxer for compression, inlined into the builder
  vendor/mp4-muxer.js          mp4-muxer, MP4 writer for compression, inlined into the builder
example/                     a sample generated report, its exported PDF, a sample photo gallery and a sample video review
cc0_photos/                  public-domain photos used for the sample and screenshots
readme_assets/               images used in this readme (sources in readme_assets/src/)
shots/                       full-size screenshots of the builder, review file, PDF and gallery
icon.svg                     app icon
```

PDF generation uses [jsPDF](https://github.com/parallax/jsPDF) (MIT licence), which is built into the file. Video compression uses the browser's WebCodecs API with [mp4box.js](https://github.com/gpac/mp4box.js) (BSD-3-Clause licence) to read MP4 files and [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT licence) to write them; both are built into the builder.
