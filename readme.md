<p align="center">
  <img src="readme_assets/hero.png" width="1100" alt="Image Notes: drop in the photos, mark them up in the editor, export the PDF, or export a themed photo gallery">
</p>

<p align="center">
  <a href="#get-started"><img src="readme_assets/btn_get_started.png" width="172" alt="Get started"></a>&nbsp;
  <a href="#how-it-works"><img src="readme_assets/btn_how_it_works.png" width="184" alt="How it works"></a>&nbsp;
  <a href="#features"><img src="readme_assets/btn_features.png" width="152" alt="Features"></a>
</p>

# Image Notes

Image Notes turns a folder of photos into a report you can review and print. Drop a batch of images into the builder, sort them into named sections, and click **Generate review HTML**. You get one standalone HTML file with every image embedded. Anyone can open that file, click a card to add a caption, notes and markup, approve or disapprove each image (or many at once), and export it all to PDF. If you just want to show the photos, **Export photo gallery** makes a second kind of file instead: a themed gallery in your own colours, with no review tools.

There is nothing to install and no server. Everything runs in your browser, offline, and your photos are never uploaded.

## Get started

1. Download **`image_notes_builder.html`** and open it in Chrome, Edge, Firefox or Safari.
2. Drop in your images, or click to choose them. A counter shows progress while they load.
3. Put them in order, add sections, pick your image settings and give the report a title.
4. Click **Generate review HTML**. This downloads a single `.html` file with every image inside it. (Or click **Export photo gallery** for a plain themed gallery instead; see [Photo gallery export](#photo-gallery-export).)
5. Open that file to write notes, mark up and review the images, then click **Export to PDF**.

To see a finished result, open the sample in [`example/`](example/): a six-photo site visit with sections, markup and review status, plus the PDF it exported.

## How it works

<p align="center">
  <img src="readme_assets/how_it_works.png" width="1100" alt="Three steps: build in the builder, review by clicking cards in the generated file, export the PDF">
</p>

#### 1. Build (the builder)
- Drop in a batch of images. Drag the tiles to change the order: the other tiles slide aside while you drag, so you can see the new order before you let go. The ← → buttons do the same thing.
- Select several tiles at once: **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) adds or removes one, and **Ctrl/⌘+A** selects everything. Drag any selected tile and the whole selection moves together, keeping its order. The ← → and ✕ buttons on a selected tile act on the whole selection. **Esc** or **Clear** deselects.
- Click **Add section** to group images under a name, such as "Exterior & roof" or "Site & grounds". Drag a section header to move it; the images that follow it belong to it.
- Choose numbering that runs straight through (1, 2, 3…) or restarts in each section (1.1, 1.2, 2.1…).
- When you're ready, click **Generate review HTML** for the review file, or **Export photo gallery** for a themed gallery (see [Photo gallery export](#photo-gallery-export)). Until you've done one of these, an amber **Not generated yet** badge shows, and refreshing or closing the page asks you to confirm first, because the builder doesn't keep your images anywhere.

#### 2. Review (the generated file)
- Each image is a card showing its thumbnail (with any markup), number, caption, review status and the first lines of its notes. **Click a card** to open it in the editor.
- In the editor, give the image a caption and notes, click **Mark up** to draw on it, and click **Approve** or **Disapprove**. Everything you type shows on the card straight away. The header keeps a running count of approved, disapproved and still-to-review images.
- Use **←** and **→** (or the side buttons) to move between shots without leaving the editor; while you are typing, the arrows move the cursor instead. Click the image to see it full size. Press **Esc**, click **✕** or click outside the editor to close it.
- Use **View** in the header to switch between **List** (one card per row, thumbnail beside the text) and a **grid of 2, 3 or 4 columns**, so you can scan many photos at once. The file remembers your choice, and on narrow screens the grid uses fewer columns.
- Select several images with the checkbox on each card. **Shift-click** selects a range, **Ctrl-click** (⌘-click on Mac) on a card adds it to the selection without opening it, and **Ctrl/⌘+A** or **Select all** selects everything. A bar then lets you **Approve**, **Disapprove** or **Clear status** for all of them at once. Press **Esc** to deselect.

#### 3. Export
- **Export to PDF** puts one image per page, with its caption, notes and any markup. Long notes continue onto the next page.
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
| Click-to-edit cards | Generated file | Each image is a simple card; click it to open the editor with caption, notes, markup and review buttons |
| Arrow-key navigation | Generated file | **←** / **→** move between shots in the editor (not while typing); **Esc** closes it |
| Notes & captions | Generated file | A caption and a notes box for each image, previewed on its card |
| Markup | Generated file | Pen, highlighter, arrow and box, in 6 colours and 3 sizes, with undo and redo |
| Approve / disapprove | Generated file | Disapproved images are greyed out, and the status is shown in the PDF |
| Bulk review | Generated file | Select several images (Shift / Ctrl-click) and approve or disapprove them together |
| Grid view | Generated file | List view, or a grid of 2, 3 or 4 columns |
| Save notes into file | Generated file | Saves your notes, markup and review status back into the same HTML file (Chrome/Edge), or downloads an updated copy in other browsers |
| Allow-editing bar | Generated file | On open in Chrome/Edge, one click grants permission to save straight into the file |
| Unsaved-changes warning | Generated file and builder | A badge shows work that isn't in a file yet, and refreshing or closing the page asks first |
| Export to PDF | Generated file | One image per page, with optional section title pages |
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
image_notes_builder.html     the builder (the only file you need)
example/                     a sample generated report, its exported PDF, and a sample photo gallery
cc0_photos/                  public-domain photos used for the sample and screenshots
readme_assets/               images used in this readme (sources in readme_assets/src/)
shots/                       full-size screenshots of the builder, review file, PDF and gallery
icon.svg                     app icon
```

PDF generation uses [jsPDF](https://github.com/parallax/jsPDF) (MIT licence), which is built into the file.
