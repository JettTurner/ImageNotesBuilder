<p align="center">
  <img src="readme_assets/hero.png" width="1100" alt="Image Notes: drop in the photos, mark them up in the editor, export the PDF, or export a themed photo gallery">
</p>

<p align="center">
  <a href="#get-started"><img src="readme_assets/btn_get_started.png" width="172" alt="Get started"></a>&nbsp;
  <a href="#how-it-works"><img src="readme_assets/btn_how_it_works.png" width="184" alt="How it works"></a>&nbsp;
  <a href="#features"><img src="readme_assets/btn_features.png" width="152" alt="Features"></a>
</p>

# Image Notes

Image Notes turns a folder of photos and video clips into a report you can review and print. Drop a batch of images and videos into the builder, sort them into named sections, and click **Generate review HTML**. You get one standalone HTML file with every image (and video, up to a size limit) embedded. Anyone can open that file, click a card to add a caption, notes and markup, approve or disapprove each image (or many at once), step through a video frame by frame, draw straight on the picture and comment on a frame, a range of frames, a clip or the whole video, and export it all to PDF. If you just want to show the photos, **Export photo gallery** makes a second kind of file instead: a themed gallery in your own colours, with no review tools.

There is nothing to install and no server. Everything runs in your browser, offline, and your photos and videos are never uploaded.

## Get started

1. Download **`image_notes_builder.html`** and open it in Chrome, Edge, Firefox or Safari (video compression needs Chrome or Edge).
2. Drop in your images and videos, or click to choose them. A counter shows progress while they load.
3. For each video the builder first offers to **Downres / compress** it (choose a size and quality and click Compress, or **Keep original**), then opens **Video settings**: confirm the frame rate, check the detected cuts on the scrub bar, pick embed or sidecar, and click **Confirm settings**.
4. Put everything in order, add sections, pick your image settings and give the report a title.
5. Click **Generate review HTML**. This downloads a single `.html` file with every image inside it. (Or click **Export photo gallery** for a plain themed gallery instead; see [Photo gallery export](#photo-gallery-export).)
6. Open that file to write notes, mark up and review the images and videos, then click **Export to PDF**.

To see a finished result, open the samples in [`example/`](example/): a six-photo site visit with sections, markup and review status, plus the PDF it exported, and [`video_review_example.html`](example/video_review_example.html), a short embedded video with three photos and a comment of each type, plus the PDF it exported ([`video_review_example.pdf`](example/video_review_example.pdf)) and the same export in the dark PDF theme ([`video_review_example_dark.pdf`](example/video_review_example_dark.pdf)).

## How it works

<p align="center">
  <img src="readme_assets/how_it_works.png" width="1100" alt="Three steps: build in the builder, review by clicking cards in the generated file, export the PDF">
</p>

#### 1. Build (the builder)
- Drop in a batch of images. Drag the tiles to change the order: the other tiles slide aside while you drag, so you can see the new order before you let go. The ← → buttons do the same thing.
- Select several tiles at once: **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) adds or removes one, and **Ctrl/⌘+A** selects everything. Drag any selected tile and the whole selection moves together, keeping its order. The ← → and ✕ buttons on a selected tile act on the whole selection. **Esc** or **Clear** deselects.
- Click **Add section** to group images under a name, such as "Exterior & roof" or "Site & grounds". Drag a section header to move it; the images that follow it belong to it.
- Choose numbering that runs straight through (1, 2, 3…) or restarts in each section (1.1, 1.2, 2.1…).
- Drop in a video (MP4 with H.264 and WebM play in every browser; MOV, ProRes and HEVC files are skipped with a note unless your browser can decode them). The builder offers to compress it first ([Downres / compress before processing](#downres--compress-before-processing)), then plays a short part of it to estimate the frame rate, scans it for hard cuts and opens [Video settings](#video-settings).
- Videos up to **300 MB** are embedded in the review file. Bigger files are referenced instead (a "sidecar"): the review file plays the video from the same folder, so keep the two files together. You can also choose the sidecar option for smaller files to keep the HTML small.
- When you're ready, click **Generate review HTML** for the review file, or **Export photo gallery** for a themed gallery (see [Photo gallery export](#photo-gallery-export)). Until you've done one of these, an amber **Not generated yet** badge shows, and refreshing or closing the page asks you to confirm first, because the builder doesn't keep your images anywhere.

#### 2. Review (the generated file)
- Each image is a card showing its thumbnail (with any markup), number, caption, review status and the first lines of its notes. **Click a card** to open it in the editor.
- In the editor, give the image a caption and notes, click **Mark up** to draw on it, and click **Approve** or **Disapprove**. Everything you type shows on the card straight away. The header keeps a running count of approved, disapproved and still-to-review images.
- Use **←** and **→** (or the side buttons) to move between shots without leaving the editor; while you are typing, the arrows move the cursor instead. Click the image to see it full size. Press **Esc**, click **✕** or click outside the editor to close it.
- Use **View** in the header to switch between **List** (one card per row, thumbnail beside the text) and a **grid of 2, 3 or 4 columns**, so you can scan many photos at once. The file remembers your choice, and on narrow screens the grid uses fewer columns.
- Select several images with the checkbox on each card. **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) on a card adds it to the selection without opening it, and **Ctrl/⌘+A** or **Select all** selects everything. A bar then lets you **Approve**, **Disapprove** or **Clear status** for all of them at once. Press **Esc** to deselect.
- A video gets a player block instead of a single card, with its own comment panel; see [The video player in the review file](#the-video-player-in-the-review-file).

#### 3. Export
- **Export to PDF** puts one image per page, with its caption, notes and any markup; for a video, a contact sheet of all its comments and then a page per comment. The export date and time is on every page. See [PDF export](#pdf-export).
- You can choose Letter or A4, portrait or landscape, a title page for each section, and whether to leave disapproved images out.

Just want to share the photos? Skip review and use [Photo gallery export](#photo-gallery-export) from the builder.

## Downres / compress before processing

<p align="center">
  <img src="shots/video_compress.png" width="900" alt="The Downres / compress dialog: resolution and quality choices with a size estimate">
</p>

When you add a video, the builder offers to shrink it before doing anything else with it. This is optional: click **Keep original** to skip it.

- **Resolution:** Original, 1080p, 720p, 540p or 360p, measured on the short side. The aspect ratio is kept and nothing is upscaled; sizes that are not smaller than the source are greyed out.
- **Quality:** High (looks like the original), Medium (fine for review) or Small (smallest file, soft detail). The dialog shows the size now and an estimate of the size and pixel dimensions after compressing, and warns when the result would not be smaller than the original or would still be over the 300 MB embed limit.
- **Over 300 MB:** files that are too big to embed get a note suggesting 720p Medium, with an estimate, so the video can travel inside the review file instead of as a sidecar. 720p is pre-selected for them.
- **Runs first.** Compressing happens before the frame-rate estimate, cut detection, timeline thumbnails and embedding, so everything downstream uses the smaller file.
- **Every frame is kept.** Frames are decoded and re-encoded one to one, with the same timestamps, so the output has the same frame count as the source and frame numbers and timecodes in comments match the original. MP4 input is demuxed so each frame keeps its own timestamp; WebM (or an MP4 the demuxer or decoder refuses) is stepped frame by frame at the estimated frame rate. The output is always an MP4 with H.264 video.
- **Audio:** AAC audio is passed through untouched. Any other audio is decoded and re-encoded, to AAC if the browser has an AAC encoder and otherwise to Opus inside the MP4 (Chrome has no AAC encoder, so there it is Opus, which Chrome, Edge and Firefox play). If neither works, the audio is dropped and the dialog says so.
- **Progress, Cancel, Finishing.** A progress bar shows the percentage, time elapsed and time left while frames are compressed, then **Finishing** (and *encoding audio* / *writing file*) while the encoder and the file are closed out. **Cancel (keep original)** stops the run and keeps the original file.
- **Stall watchdog.** If nothing moves for about 10 seconds (no bytes read, frames decoded, frames encoded or audio written) the run stops with an error message, the original file is kept, and the stage counts are logged to the browser console. It never hangs silently.
- **Afterwards,** the **Size** section of Video settings shows what you have (for example `720p · 27.4 MB (was 679.9 MB)`) with three buttons: **Compress again…** reopens the dialog on the original file with different choices, **Download compressed file** saves the compressed MP4, and **Use original** goes back to the file you dropped in. The image tile on the builder page shows the same summary.
- **Sidecar naming.** The compressed file is named `<name>_720p.mp4` (or `_1080p`, `_540p`, `_360p`, or `_compressed` when the size is kept). If the compressed video is still stored as a sidecar, download it from Video settings and keep it next to the review HTML; the review file references that name.
- **Browser support.** Needs WebCodecs with an H.264 encoder, which Chrome and Edge have. In other browsers the dialog does not appear, the Size button is disabled with the reason, and the rest of the video workflow is unchanged.
- **Remembered choice.** The last resolution and quality you picked are remembered in the browser and pre-selected next time.

## Video settings

<p align="center">
  <img src="shots/video_settings.png" width="1100" alt="Video settings: the preview with the filmstrip scrub bar, transport buttons and the clip list; frame rate, start timecode, storage, size and cuts on the right">
</p>

Video settings opens for each video after it is loaded (and after compression, if you chose it). Click **Confirm settings** when you are done, or **Cancel** / **Esc** to go back without saving the settings.

- **Preview.** The video is shown at its real aspect ratio, letterboxed when needed, with a **timecode · frame** overlay.
- **Scrub bar.** Under the preview is a filmstrip of the whole video. Click or drag on it to move through the video; hover to see the timecode and frame number at that point. White lines mark the cuts; click a line to jump to that cut. The thumbnails are drawn clip by clip: each clip (from one cut to the next) shows only its own frames, fitted to its width, so no thumbnail ever runs across a cut. A clip narrower than one thumbnail gets a single squeezed frame.
- **Buttons:** **Play**, **◀◀ 1 s**, **◀ 1 frame**, **1 frame ▶**, **1 s ▶▶**, **|◀ Cut**, **Cut ▶|** and **＋ Add cut at this frame**. The keyboard shortcuts are in the [table below](#keyboard-shortcuts).
- **Frame rate.** Estimated by playing about a second of the video, then shown in the drop-down (23.976, 24, 25, 29.97, 30, 50, 59.94, 60 or a custom value). Check it against the source, because frame numbers and timecodes depend on it. If you change it after the cuts were scanned, a warning asks you to **Rescan**.
- **Start timecode.** `HH:MM:SS:FF`, non-drop, default `00:00:00:00`. All timecodes in the review file and PDF are offset by it.
- **Storage.** **Embed in the review HTML** (files up to 300 MB; the note shows what the video will add to the review file) or **Keep as a separate file (sidecar)**. Files over 300 MB can only be sidecars unless you compress them.
- **Size.** The compress controls described above: **Downres / compress…** or **Compress again…**, **Download compressed file**, **Use original**.
- **Cuts.** **Detect cuts automatically** finds hard cuts by comparing frames; **Rescan** runs it again. Dissolves, fades and very fast motion can be missed or produce false cuts: scrub to a frame and click **Add cut at this frame**, or remove a cut with the ✕ on its clip. Untick detection for a single continuous shot.
- **Clips.** The list under the preview shows every clip with its thumbnail (taken three frames into that clip, never from the shot before it), in and out timecodes and frame count. The clip under the playhead is highlighted; **Go** seeks to its first frame.

## The video player in the review file

<p align="center">
  <img src="shots/video_player.png" width="1100" alt="The video player in the review file: clip list on the left, the picture with its timeline and controls, the comment panel on the right">
</p>

In the review file a video is a player block: a **clip outliner** on the left, the picture in the middle with its timeline and controls, and a **comment panel** on the right. The outliner and the panel run the full height of the player column and scroll on their own; on narrow windows they stack under the picture.

- **Outliner.** Every clip with its thumbnail, timecodes, frame count and comment count. Click a clip to jump to its first frame; the clip at the playhead is highlighted.
- **Picture and overlay.** The frame is shown with a **timecode · frame · clip** overlay. Stepping is frame-accurate at the frame rate confirmed in the builder.
- **Timeline.** A filmstrip of thumbnails drawn clip by clip between the white cut lines, so each clip shows only its own frames and nothing crosses a cut. A coloured dot marks every frame comment (grey, green or red by status) and a bar every range comment. Hover to see the frame, or the comment's marked-up still, before you click; click or drag to scrub.
- **Controls:** Play, −1 f, +1 f, −1 s, +1 s, Prev comment, Next comment, Prev cut, Next cut, **In**, **Out**, Clear (In/Out), **Draw**, and the **Show markup while playing** checkbox.
- **Drawing on the video.** Click **Draw** (or press **D**) and draw straight over the picture with the pen, highlighter, arrow or box, in six colours and three sizes, with undo, redo and clear. Strokes go to the comment at this frame; if there is none, a frame comment is created for you (a range comment when In and Out are set). Click **Stop drawing** (the same button) or press **D** or **Esc** to finish. Markup is stored in video pixels, so it lines up at any window size, and the marked-up still used by the cards and the PDF is captured automatically.
- **Seeing markup.** When you pause, scrub or step onto a commented frame, or anywhere inside a commented range, its markup is drawn over the video. While playing, markup shows for about half a second on its frame; untick **Show markup while playing** to hide it then.
- **Four kinds of comment.** The buttons at the top of the panel add a **Frame comment** (the current paused frame; **C** does the same), a **Range comment** (from the In point to the Out point), a **Clip note** (the clip at the playhead) or a **Video note** (the whole video). Each shows in the panel with its timecode or range, a status dot and a stroke count.
- **Read, then edit.** Click a comment to seek to it and read it: caption, full notes, status, timecode and **Go to frame**, with its markup over the video. Click **Edit** to open the caption and notes fields with **Approve**, **Disapprove**, **Draw** and **Delete**; click **Done** or press **Esc** to close the editor again (Esc works in the text fields too). Only one comment is open for editing at a time, and a new comment opens in edit mode straight away. The comment at the current frame or range highlights by itself as you scrub.
- **Cards too.** Each comment is also a card under the player, grouped by clip, so you can review, multi-select and bulk approve or disapprove video comments together with photos. Clicking a card scrolls to the player, seeks to the frame and selects the comment. In the photo editor, **←/→** skip the video comments.
- **Saving.** Video comments autosave in the browser like everything else and go into the file with **Save notes into file**; the **Unsaved changes** badge covers them too.
- **Sidecar video.** If the video was stored as a sidecar file and it isn't next to the HTML, the player shows a **Choose video file** button. When the HTML is opened straight from disk, the browser can play a sidecar video but won't let the page read its pixels, so the same button appears once before frame stills can be captured; choose the file and carry on.

<p align="center">
  <img src="shots/video_comment_editor.png" width="1100" alt="A range comment open for editing in the comment panel, with an arrow drawn over the video">
</p>

## Themes

<p align="center">
  <img src="shots/theme_dark_review.png" width="1100" alt="The review file in the dark theme: video player, timeline, comment panel and drawing toolbar">
</p>

Every part has a light and a dark theme:

- **Builder:** the **Light / Dark / System** control in the header. *System* (the default) follows your operating system setting. The choice is remembered in this browser, and new review files start with the theme chosen here.
- **Review file:** the same **Theme** control in its header, remembered per file in the browser. Cards, the editor, the lightbox, the video player, the timeline, the comment panel and the drawing toolbar all follow it. Markup keeps the colours it was drawn in, approved stays green and disapproved stays red, and video frames keep their black letterboxing.
- **Photo gallery:** the export dialog has a **Light / dark** block: pick the base, and optionally add a **Light / dark switch** to the gallery itself. Your own theme colours are kept; the switch adds the matching other version with the same accent.
- **PDF:** the **Light theme (prints better) / Dark theme** choice next to the page size. Light is the default. The dark PDF has dark pages with light text on every page: photo pages, section pages, video contact sheets and per-comment pages. Images and markup are unchanged. A sample is in [`example/video_review_example_dark.pdf`](example/video_review_example_dark.pdf); its file name ends in `_dark`.

The colours live in one place in each file (CSS variables under `[data-theme]`), and the theme is applied before the first paint, so there is no flash on load.

## PDF export

<p align="center">
  <img src="shots/video_pdf_contact.png" width="900" alt="The continuous contact sheet of all video comments in the exported PDF">
</p>

- **Photos:** one image per page with its number, caption, notes, status badge and any markup. Long notes continue onto the next page. Optional title pages for sections; optionally skip disapproved images.
- **Videos:** first one continuous **contact sheet** of all the video's comments, in frame order across the clips: video notes first, then each clip's note at the start of its clip, then its frame and range comments. Cells are 3 across in portrait and 4 across in landscape, and the sheet flows onto the next page only when a row no longer fits. Each cell shows the clip label (or *Whole video*), the timecode and frame number or the range, the still with its markup inside a border in the status colour, the caption and the first lines of the notes. After the sheet comes one **detail page per comment** with the still large, the video name, clip, timecode and frame, the full notes and the status.
- **Export stamp:** the date and time of the export, in your local time, is printed in the first page header and in every page footer, and written into the PDF's creation date and document properties.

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
| Downres / compress video | Builder | Optional shrink before processing: Original/1080p/720p/540p/360p, High/Medium/Small, size estimate, every frame and timestamp kept, AAC passed through, 10 s stall watchdog, Compress again / Download / Use original; Chrome and Edge |
| Video settings | Builder | Aspect-fitted preview with a filmstrip scrub bar (per-clip thumbnails, hover timecode, clickable cut lines), frame stepping, frame-rate estimate you confirm, start timecode, embed (up to 300 MB) or sidecar, cut detection with add/remove and Rescan |
| Click-to-edit cards | Generated file | Each image is a simple card; click it to open the editor with caption, notes, markup and review buttons |
| Arrow-key navigation | Generated file | **←** / **→** move between shots in the editor (not while typing); **Esc** closes it |
| Notes & captions | Generated file | A caption and a notes box for each image, previewed on its card |
| Markup | Generated file | Pen, highlighter, arrow and box, in 6 colours and 3 sizes, with undo and redo |
| Approve / disapprove | Generated file | Disapproved images are greyed out, and the status is shown in the PDF |
| Bulk review | Generated file | Select several images or video comments (Shift / Ctrl-click) and approve or disapprove them together |
| Grid view | Generated file | List view, or a grid of 2, 3 or 4 columns |
| Video player | Generated file | Frame-accurate stepping with a timecode/frame overlay, full-height clip outliner, per-clip thumbnail timeline with cut lines, comment markers, range bars and hover preview |
| In-player drawing | Generated file | Draw straight over the video (D): pen, highlighter, arrow, box; markup shown when scrubbing onto the frame or range and briefly while playing |
| Comment panel | Generated file | Frame, range, clip and video comments beside the picture; click to read, Edit, Done/Esc; new comments open in edit mode |
| Save notes into file | Generated file | Saves your notes, markup and review status back into the same HTML file (Chrome/Edge), or downloads an updated copy in other browsers |
| Allow-editing bar | Generated file | On open in Chrome/Edge, one click grants permission to save straight into the file |
| Unsaved-changes warning | Generated file and builder | A badge shows work that isn't in a file yet, and refreshing or closing the page asks first |
| Export to PDF | Generated file | One image per page, with optional section title pages; for videos a continuous contact sheet of all comments and a page per comment |
| Export timestamp | Generated file | The export date and time (local) on the first page, in every footer and in the PDF metadata |
| Photo gallery export | Builder | A second, themed standalone gallery file with a lightbox and no review features |
| Light / dark theme | Builder, generated file, gallery and PDF | Light / Dark / System in the builder and review file headers, remembered in the browser; a light/dark base and optional switch for the gallery; Light or Dark pages for the PDF (Light prints better) |

### Image settings

| Setting | Options | Default |
|---|---|---|
| Format | JPEG, WebP, PNG (lossless) | JPEG |
| Quality | 40–100% | 82% |
| Max size (longest side) | 1200, 1600, 2000, 2560, 3200 px or original | 2000 px |
| Numbering | Continuous, or restart in each section | Continuous |

Images are compressed when you click **Generate review HTML** or **Export photo gallery**, and your original files are not changed. The builder estimates how big the generated file will be before you generate it. In the sample, six photos totalling 6.2 MB came out as a 2.3 MB file using WebP at 75% and 1600 px. The PDF export always converts images to JPEG, so WebP and PNG files print correctly too. If your browser can't save WebP images, that option is turned off.

## Keyboard shortcuts

None of these fire while you are typing in a text field, except where noted.

**Builder: Video settings**

| Key | Action |
|---|---|
| Space | Play / pause |
| ← / → or , / . | One frame back / forward |
| Shift+← / Shift+→ | One second back / forward |
| ↑ / ↓ | Previous / next cut |
| Esc | Close the dialog (Cancel) |

In the compress dialog, **Esc** means Keep original (or Cancel while a run is in progress).

**Review file: video player** (while a player is active and no photo editor is open)

| Key | Action |
|---|---|
| Space | Play / pause |
| ← / → or , / . | One frame back / forward |
| Shift+← / Shift+→ | One second back / forward |
| J | One second back |
| K | Pause |
| L | Play; press again to speed up (2×, 4×, 8×) |
| [ / ] | Previous / next comment |
| ↑ / ↓ | Previous / next cut |
| I / O | Set the In / Out point |
| C | Comment on this frame |
| D | Draw on / off |
| Esc | Close the comment editor; otherwise stop drawing; otherwise clear In/Out. Also closes the editor from inside its caption and notes fields |

**Review file: photos and cards**

| Key | Action |
|---|---|
| ← / → | Previous / next shot in the photo editor (skips video comments) |
| Esc | Close the editor or the full-size view; otherwise deselect |
| Ctrl/⌘+A | Select all cards |
| Ctrl/⌘+S | Save notes into file |

## Saving your work

- **Auto-save:** notes, markup, review status, video comments and section names are saved in the browser as you type. If you reopen the same file in the same browser, they come back.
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
- **Light / dark:** the base of your colours (switching it swaps them for the matching light or dark version with the same accent), and an optional **Light / dark switch** button in the gallery, remembered per gallery in the browser.
- **Export** downloads `<title>_gallery.html`. The images are compressed with the same format, quality and max size settings as the review file, and the same size estimate is shown. Your last theme and options are remembered in the browser.

The gallery file has a title header, optional section headings with jump links, a responsive grid, and a full-screen lightbox: click an image, then use the arrows, ← / → / Home / End, or swipe; Esc, ✕ or clicking the backdrop closes it. There is no drag-and-drop and nothing to edit, so it's safe to send as-is. A sample is in [`example/14_Harbor_Lane_gallery.html`](example/14_Harbor_Lane_gallery.html).

## Known limits and what was not verified

- Markup can't be moved or edited after it's drawn. Use undo or clear instead.
- In the PDF, markup is part of the image and can't be edited.
- Drag-and-drop reordering in the builder needs a mouse or trackpad. On touch screens, use the ← → buttons.
- The leave-page warning is the browser's own "Leave site?" box; its wording can't be changed.
- Large batches at original size make large files. Use the max size and quality settings to keep them easy to share.
- **Themes.** Light, Dark and System (including a live change of the system setting) were checked in Chromium; Firefox and Safari were not. The dark PDF was checked by rendering every page; the print result of a dark PDF on paper was not.
- **Browsers.** The video workflow (frame stepping, cut detection, compression, in-player drawing, PDF export) was checked in Chrome (Playwright Chromium). Firefox and Safari were not checked, and compression is not available there.
- **Variable frame rate.** Frame stepping relies on the browser's decoder and the frame rate you confirmed. Variable-frame-rate recordings (many phones) can be off by a frame.
- **HEVC and other codecs.** MOV, ProRes and most HEVC files are skipped at load with a note ("can't play in this browser") unless the browser can decode them; HEVC sources were not tested, and they compress only if the browser can decode them. Export such files as MP4 (H.264) or WebM first.
- **Very long or large files.** Compression was checked with 25 and 29.97 fps MP4 and WebM sources up to 330 MB and 4293 frames (2:52), with B-frames, edit lists, audio longer or shorter than the video, and no audio. Longer files take a while: expect roughly real time or faster at 720p on a recent laptop. Unless you compress it first, the video is embedded as-is, so a 300 MB embedded video makes a review file of about 400 MB; compress it, or use the sidecar option when the file does not need to travel alone.
- **Cut detection** finds hard cuts only. Dissolves, fades and fast motion can be missed or produce false cuts; fix them in Video settings before generating.
- **Touch and pen** input for drawing over the video and scrubbing the timeline was not tested.
- **Regenerate to get viewer changes.** The review file's code is baked in when you generate it. A review file made with an older builder keeps the older player and PDF export; generate it again with the current builder to get the current ones.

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

## Screenshots

Full-size screenshots are in [`shots/`](shots/). The video ones:

| File | Shows |
|---|---|
| [`video_compress.png`](shots/video_compress.png) | The Downres / compress dialog |
| [`video_compress_progress.png`](shots/video_compress_progress.png) | Compression in progress |
| [`video_builder.png`](shots/video_builder.png) | A video tile on the builder page |
| [`video_settings.png`](shots/video_settings.png) | Video settings with the scrub bar and clip list |
| [`video_player.png`](shots/video_player.png) | The player in the review file |
| [`video_timeline_hover.png`](shots/video_timeline_hover.png) | Hovering the timeline |
| [`video_comment_editor.png`](shots/video_comment_editor.png) | A comment open for editing, with markup over the video |
| [`video_pdf_contact.png`](shots/video_pdf_contact.png) | The contact sheet in the PDF |
| [`video_pdf_page.png`](shots/video_pdf_page.png) | A per-comment detail page in the PDF |

The dark theme:

| File | Shows |
|---|---|
| [`theme_dark_builder.png`](shots/theme_dark_builder.png) | The builder in the dark theme |
| [`theme_dark_review.png`](shots/theme_dark_review.png) | The review file in the dark theme, with the video player, comments and the drawing toolbar |
| [`theme_dark_pdf.png`](shots/theme_dark_pdf.png) | The first page of a dark PDF export (the video contact sheet) |

## Building and repository layout

The builder is assembled from the parts in `src/` by `build.js`. Edit the files in `src/`, then run:

```
node build.js
```

It needs Node (any current LTS) and nothing else: no `npm install`, no dependencies. The output is `image_notes_builder.html`, one self-contained file. The review file and gallery templates, their scripts and the vendor libraries are stored inside it as base64 and filled in when you generate.

```
image_notes_builder.html     the builder (the only file you need); built from src/ by build.js
build.js                     assembles image_notes_builder.html from the parts in src/ (run: node build.js)
src/                         the source, one file per part:
  builder.html                 builder page markup and CSS (including the Video settings and compress dialogs)
  builder-core.js              builder state, selection, settings, size estimate
  theme.js                     Light / Dark / System: applies [data-theme], the header control, localStorage and the system setting (builder and review file)
  builder-upload.js            drop zone, file picker, image decoding, adding photos and videos
  builder-tiles.js             tiles, numbering, sections, drag-reorder, unsaved warning
  builder-generate.js          encoding and writing the review file
  builder-gallery.js           the photo gallery export dialog
  builder-video.js             video probe, frame-rate estimate, Video settings dialog, scrub bar, cut detection, embedding
  builder-compress.js          Downres / compress before processing: WebCodecs pipeline, watchdog, its dialog, the Size section
  viewer.html                  review file markup and CSS
  viewer-core.js               review file data, header, start-up
  viewer-markup.js             the draw-over tool (pen, highlighter, arrow, box), shared by photos and the video player
  viewer-cards.js              cards, list and grid views, multi-select
  viewer-editor.js             the photo editor modal and lightbox
  viewer-save.js               autosave, Save notes into file, Allow-editing bar
  viewer-pdf.js                Export to PDF: photos, shared page helpers, export stamp
  viewer-video.js              the video player, timeline, drawing overlay, comment panel, video PDF pages
  gallery.html                 the photo gallery template
  vendor/jspdf.umd.min.js      jsPDF 2.5.1 (MIT), inlined into the review file
  vendor/mp4box.all.min.js     mp4box.js 0.5.4 (BSD-3-Clause), MP4 demuxer for compression, inlined into the builder
  vendor/mp4-muxer.js          mp4-muxer 5.2.2 (MIT), MP4 writer for compression, inlined into the builder
example/                     a sample generated report, its exported PDF, a sample photo gallery (with the light/dark switch) and a sample video review with its light and dark PDFs
cc0_photos/                  public-domain photos used for the sample and screenshots
readme_assets/               images used in this readme (sources in readme_assets/src/)
shots/                       full-size screenshots of the builder, review file, PDF and gallery
icon.svg                     app icon
```

PDF generation uses [jsPDF](https://github.com/parallax/jsPDF) (MIT licence), which is built into the review file. Video compression uses the browser's WebCodecs API with [mp4box.js](https://github.com/gpac/mp4box.js) (BSD-3-Clause licence) to read MP4 files and [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT licence) to write them; both are built into the builder.
