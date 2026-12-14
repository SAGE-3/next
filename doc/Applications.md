# Applications

SAGE3 provides a variety of applications that can be placed on the infinite canvas of a board. Each application runs inside a resizable window and is synchronized across all connected users in real time.

**Default Toolbar:** Every application includes a default toolbar with buttons to **Zoom to App**, **Duplicate**, and **Close**. The toolbars listed below describe the additional controls specific to each application.

---

## AssetLink

> *Opens automatically when files that are not natively supported by SAGE3 are dropped onto the board.*

Displays a download button to a file stored in the asset manager. Clicking the download icon will download the file locally to the user's computer. AssetLinks backgroudn are always orange. 

![AssetLink](images/applications/applications_assetlink.jpeg)

![AssetLinkToolbar](images/applications/applications_assetlink_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Download Asset | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the linked file |

---

## BoardLink

Paste a SAGE3 board URL onto the canvas to create a BoardLink. It displays a minimap preview of the linked board, giving you a visual snapshot of its layout. Click `Enter Board` to navigate directly to that board. Useful for organizing multi-board workflows or linking related workspaces. BoardLinks are easy to identify by their blue backgrounds.

<!-- TODO: Screenshot of BoardLink app -->
![BoardLink](images/applications/applications_boardlink.jpeg)

<!-- TODO: Screenshot of BoardLink toolbar -->
![BoardLinkToolbar](images/applications/applications_boardlink_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Enter Board | Button |  | Navigate to the linked board |
| Update Board Name | Text Input | | Edit the displayed board name (other-server links only) |
| Update | Button | | Submit the updated board name (other-server links only) |

---

## Calculator

A simple calculator for performing basic arithmetic. Supports addition, subtraction, multiplication, and division. A built-in history lets you review past calculations.

![Calculator](images/applications/applications_calculator.jpeg)

![CalculatorToolbar](images/applications/applications_calculator_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| View History | Button | <img src="icons/applications/MdList.svg" width="20" /> | Opens a drawer showing past calculations |
| Copy Result | Button | <img src="icons/applications/MdCopyAll.svg" width="20" /> | Copies the current result to your clipboard |

---

## Chat

A messaging application for communicating with other users on the board **and with SAGE Intelligence**, the built-in AI assistant. Chat windows can be placed anywhere on the canvas, letting you organize multiple conversations spatially alongside your other work.

![Chat](images/applications/applications_chat.jpeg)

![ChatToolbar](images/applications/applications_chat_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Download Transcript | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Downloads the full chat history as a `.txt` file |

### Asking the AI

Type a message to chat normally; the AI answers questions, brainstorms, and summarizes. The model used depends on your server's configuration and the model you select — see [AI Configuration](Server-Deployment.md#ai-configuration). The AI can only perform a task when the selected model has the matching capability (for example, image questions need a `vision`-capable model), and the Chat app will tell you when a request isn't supported by the current model.

### Commands

Typing a message that starts with **`/`** runs a command instead of sending the message to the conversation. Commands act for you alone — their results appear in a notification or on the board, never as a message everyone sees.

| Command | Does |
|---|---|
| `/image <description>` | Generates an image from the description and opens it on the board. Also `/img`, `/draw`. |
| `/help` | Lists the available commands. Also `/?`. |

Command names are case-insensitive, and anything that only *looks* like a command — `http://example.com/page`, or `and/or` — is sent as an ordinary message. Mistyping a command shows the list rather than posting the typo to the conversation.

### Generating images

There are two ways to get an image:

- **`/image <description>`** — the text you type is the prompt. Use this for anything you can describe.
- **The "Generate Image" button**, shown when a Stickie is linked to the Chat, illustrates the linked note's text.

Either way the image is generated, saved into the room's assets, and opened as an ImageViewer window on the board, linked back to the Chat that made it. Image generation needs a model that declares the `imagegen` capability — see [AI Configuration](Server-Deployment.md#ai-configuration) — so it is not available with a personal API key, which is assumed to cover text tasks only.

### Diagrams

When an answer contains a Mermaid code block (a fenced block marked `mermaid`), its header shows an **Open in App** button <img src="icons/applications/BsDiagram3.svg" width="20" /> next to **Copy**. It opens the diagram in a [Mermaid](#mermaid) app next to the Chat, linked to it.

Example prompts: *"Draw a flowchart of the steps to publish a dataset, as a Mermaid diagram."*, *"Show the classes of this code as a Mermaid class diagram."*

### Asking about content (images, PDFs, sticky notes)

You can ask the AI about content already on the board:

1. Select one or more apps of the **same type** (use the lasso to select several).
2. Click **Open in Chat** in the lasso toolbar. A Chat opens linked to those apps, and your questions are answered using their content.

This works with **ImageViewer**, **PDFViewer**, and **Stickie** apps. You can also link more apps to an existing Chat later.

#### Images

Link up to **6 images** and ask about them together. Depending on the question, the AI either:

- **Describes or compares** the images (it can refer to "Image 1", "Image 2", … so it attributes details to the right one); or
- **Filters / selects** — for questions like *"which of these images contain a bird?"* or *"pick the best image for this text"*, the matching images are **selected on the board** for you.

Example prompts: *"Compare these figures — which shows the strongest trend?"*, *"Generate a publication-ready caption for this image."*, *"Extract 3–5 keywords for these images."* Linking more than 6 images prompts you to unlink some, since too many degrade accuracy and exhaust the model's context.

#### PDFs

Link up to **5 PDFs** and ask questions across all of them. Prefix a question with **`@S`** to send it to the AI. The documents are indexed once, then the most relevant passages are retrieved and re-ranked to answer; each excerpt is labeled by document so the AI can compare papers and attribute facts. Title/author/metadata questions read the document head, summary/comparison questions use the full labeled text, and follow-up questions remember the conversation.

Example prompts: *"@S What is the title and who are the authors?"*, *"@S Summarize the key findings of each paper."*, *"@S What topics do these papers have in common?"*, *"@S How does the method in Document 2 differ from Document 1?"* Linking more than 5 PDFs prompts you to unlink some.

---

## Clock

Displays the current time for any timezone. Useful for distributed teams working across different time zones or for displaying clocks on shared display walls.

![Clock](images/applications/applications_clock.jpeg)

![ClockToolbar](images/applications/applications_clock_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Timezone | Dropdown | | Select a timezone |
| 24 Hour | Toggle | | Switch between 12-hour and 24-hour format | 
| Color | Color Picker | | Change the clock digit color |

---

## CoBrowser

A shared web browser that streams a live Firefox session to all users on the board. Unlike a standard Webview (where each user loads the page independently), CoBrowser gives everyone a synchronized view of the same browser instance, including scroll position, interactions, and audio. The owner can choose to let all users control the browser, or lock it so only they can interact. Works in both the Electron desktop client and standard web browsers.

> **Note:** CoBrowser requires a VEO server to be configured on the SAGE3 server. Contact your server administrator if it is unavailable.

<!-- TODO: Screenshot of CoBrowser app -->
![CoBrowser](images/applications/applications_cobrowser.jpeg)

<!-- TODO: Screenshot of CoBrowser toolbar -->
![CoBrowserToolbar](images/applications/applications_cobrowser_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Lock / Unlock Control | Toggle | | (Owner only) When locked, only the owner can interact with the browser. When unlocked, all users can control it. |
| Paste Clipboard | Button | | Pastes your local clipboard text into the browser session |
| Toggle Audio | Toggle | <img src="icons/applications/MdVolumeUp.svg" width="20" /> <img src="icons/applications/MdVolumeOff.svg" width="20" /> | Enable or disable audio from the browser session |

---

## CodeEditor

A collaborative code editor for writing and reviewing code in real time. Changes are synchronized across all users, making it ideal for pair programming, code reviews, or group problem-solving. Supports many languages including Python, JavaScript, TypeScript, C/C++, Java, HTML, CSS, JSON, Markdown, Mermaid, R, and YAML.


![CodeEditor](images/applications/applications_codeeditor.jpeg)

![CodeEditorToolbar](images/applications/applications_codeeditor_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Language | Dropdown | | Select the programming language |
| Font Size - | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the font size |
| Font Size + | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the font size |
| Read Only / Edit | Toggle | <img src="icons/applications/MdLock.svg" width="20" /> <img src="icons/applications/MdLockOpen.svg" width="20" /> | Toggle between locked and editable modes |
| Save to Asset Manager | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Upload the code to the server's asset manager |
| Download | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the code as a file |
| Preview | Button | <img src="icons/applications/MdSlideshow.svg" width="20" /> | For Markdown or HTML, opens a rendered preview. For Mermaid, opens the diagram in a [Mermaid](#mermaid) app that updates as you edit |

---

## CSVViewer

> *Opens automatically when a CSV file is uploaded to the board.*

A tabular viewer for CSV files. The table is rendered using virtualization for efficient handling of large datasets. View-only -- data manipulation is not supported.

<!-- TODO: Screenshot of CSVViewer app -->
![CSVViewer](images/applications/applications_csvviewer.jpeg)

<!-- TODO: Screenshot of CSVViewer toolbar -->
![CSVViewerToolbar](images/applications/applications_csvviewer_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Download CSV | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original CSV file |

---

## DeepZoomImage

> *Opens automatically when a large image is uploaded and processed into DeepZoom format.*

A viewer for DeepZoom images -- a tiled format for displaying extremely large, high-resolution images efficiently. Large images uploaded to the asset manager are processed and converted to DeepZoom format automatically. Pan and zoom smoothly through the image at any scale. The title shows the file name and the image size in pixels.

![DeepZoomImage](images/applications/applications_deepzoomimage.jpeg)

*A 57,844 x 55,320 pixel image of the Orion Nebula, zoomed to 33%, with the overview window in the top right corner and the app toolbar below.*

**Shared view:** the zoom, position, rotation, flip and overview window are shared: when anyone moves through the image, everyone viewing the board follows.

**Mouse:** the wheel zooms in and out around the pointer, a click zooms in on the clicked point (**Shift** + click zooms out), and a drag pans the image. This works at any board zoom level. In lasso mode the image ignores the mouse, so a selection can start over it.

**Overview:** a small window in the corner shows the whole image, with a rectangle marking the part on screen. The **Overview** button shows or hides it.

**Snapshot:** saves the part of the image on screen as a PNG in the asset manager, named after the image with the date and time, and opens it in an **ImageViewer** to the right of the app, at the same width.

**Keyboard:** select the app, then with the pointer over it use **1** to zoom to 100% (one image pixel per screen pixel), **0** to show the whole image upright and not flipped, **R** to rotate right (**Shift** + **R** to rotate left), and **F** to flip.

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Zoom Out | Button | <img src="icons/applications/MdZoomOut.svg" width="20" /> | Zoom out of the image |
| Zoom level | Button | | Current zoom, where 100% is one image pixel per screen pixel. Click it to zoom to 100% |
| Zoom In | Button | <img src="icons/applications/MdZoomIn.svg" width="20" /> | Zoom into the image |
| Show Whole Image | Button | <img src="icons/applications/MdZoomOutMap.svg" width="20" /> | Fit the whole image in the window, and reset rotation and flip |
| Rotate Left | Button | <img src="icons/applications/MdRotateLeft.svg" width="20" /> | Rotate the image 90° counterclockwise |
| Rotate Right | Button | <img src="icons/applications/MdRotateRight.svg" width="20" /> | Rotate the image 90° clockwise |
| Flip | Button | <img src="icons/applications/MdFlip.svg" width="20" /> | Mirror the image left to right |
| Overview | Toggle | <img src="icons/applications/MdMap.svg" width="20" /> | Show or hide the overview window |
| Snapshot | Button | <img src="icons/applications/MdCameraAlt.svg" width="20" /> | Save the current view as an image and open it next to the app |
| Download | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the DZI file |

**Several images:** select several DeepZoomImage apps together to get a toolbar that acts on all of them, for example to compare images of the same scene.

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Zoom Out | Button | <img src="icons/applications/MdZoomOut.svg" width="20" /> | Zoom out of every image |
| Zoom In | Button | <img src="icons/applications/MdZoomIn.svg" width="20" /> | Zoom into every image |
| Show Whole Images | Button | <img src="icons/applications/MdZoomOutMap.svg" width="20" /> | Fit each image in its window, and reset rotation and flip |
| Match Views | Button | <img src="icons/applications/MdSync.svg" width="20" /> | Give every image the zoom, position, rotation and flip of the first image in the selection |

---

## DOCXViewer

> *Opens automatically when a Word document (.docx) is uploaded to the board, or when one is opened from the asset manager.*

![DOCXViewer](images/applications/applications_docxviewer.jpeg)

View Word documents uploaded to the asset manager. The document is rendered directly in the browser, including text, styles, tables, lists, headers and footers, and images, and shown page by page like a printed document: each page fills the window, and the window takes the shape of the pages. The page on screen is shared: when anyone changes page, everyone viewing the board follows.

The renderer lays text out continuously, so SAGE3 splits it into pages itself: paragraphs move whole to the next page, long tables are split between rows, and each page repeats the section's header and footer. Page breaks can therefore fall in slightly different places than in Word, and an image taller than a page is cut off at the bottom of its page.

**Several pages:** the **+** and **−** buttons show more or fewer pages side by side, starting at the current one, like the PDF viewer. The window widens or narrows so the pages keep their size. Only the first page's links respond; the pages beside it are pictures of their pages.

**Keyboard:** select the app, then with the pointer over it use **→**, **↓**, **Page Down**, or **Space** for the next page, **←**, **↑**, or **Page Up** for the previous one, **Home** / **End** or **1** / **0** for the first and last, and **+** / **−** to show more or fewer pages side by side.

Only the newer `.docx` format is supported. Older `.doc` files open as an **AssetLink** with a download button. Links to web pages open in a new tab, links inside the document go to the page of their target, and embedded HTML content is not shown.

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Show Fewer Pages | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the number of pages shown side by side |
| Show More Pages | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the number of pages shown side by side |
| First Page | Button | <img src="icons/applications/MdSkipPrevious.svg" width="20" /> | Jump to the first page |
| Previous Page | Button | <img src="icons/applications/MdNavigateBefore.svg" width="20" /> | Go to the previous page |
| Next Page | Button | <img src="icons/applications/MdNavigateNext.svg" width="20" /> | Go to the next page |
| Last Page | Button | <img src="icons/applications/MdSkipNext.svg" width="20" /> | Jump to the last page |
| Page counter | Text | | Current page (or pages) and total, e.g. `3 / 12` or `3–4 / 12` |
| Download Document | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original .docx file |

---

## Drawing

A collaborative drawing for quick diagrams and sketches. Draw rectangles, rounded rectangles, ellipses, diamonds, lines, arrows, freehand pen strokes and text on a shared canvas. Everyone on the board sees each change as it happens. A bigger app window shows more of the drawing.

- **Labels**: double-click a shape, a line or an arrow to type a label. Enter saves it, Shift+Enter starts a new line, and Escape cancels.
- **Magnetic arrows**: drag a line or arrow end near a shape and it snaps to one of the shape's four anchors (the middle of each side). Attached arrows follow when the shape moves or is resized. Drag the middle handle of a line or arrow to curve it.
- **Simple settings**: lines and text come in Small, Medium and Large, with eight colours for lines and the same eight as light fills.
- **Your own view**: each person pans and zooms on their own. Pan with the Pan tool, the middle mouse button, or by holding the space bar while dragging. The mouse wheel zooms the drawing while the app is selected.
- **Editing**: Shift-click, or drag a box across shapes, to select several (the box selects every shape it touches); group them, change their order, or align them. Undo and redo only affect your own changes.
- **Keyboard**, while the app is selected: Delete removes the selection, Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z redoes, Ctrl/Cmd+G groups, Ctrl/Cmd+Shift+G ungroups, the arrow keys move the selection (10 units with Shift), and Escape clears it.
- **Dark mode**: the canvas and the colours follow the SAGE3 colour mode, with light lines and darker fills on a dark canvas.
- **Export**: download the drawing, or only the selected shapes, as SVG or PNG, or save it in the Asset Manager. Exports always use the light colours on a white background.

![Drawing](images/applications/applications_drawing.jpeg)

![DrawingToolbar](images/applications/applications_drawing_toolbar.jpeg)

When the app is selected, the tools are in a column on the left of the drawing and the editing panel is along its top.

**Tools**, in the column on the left:

| Name | Icon | Description |
|------|------|-------------|
| Select | <img src="icons/applications/PiCursorBold.svg" width="20" /> | Select, move and resize shapes; drag a box across shapes to select every shape it touches |
| Pan | <img src="icons/applications/PiHandBold.svg" width="20" /> | Move your view of the drawing |
| Pen | <img src="icons/applications/PiPencilSimpleBold.svg" width="20" /> | Draw freehand; stays on until you choose another tool |
| Rectangle | <img src="icons/applications/PiSquareBold.svg" width="20" /> | Drag to draw; hold Shift for a square |
| Rounded rectangle | <img src="icons/applications/RoundRectBold.svg" width="20" /> | Drag to draw; hold Shift for a square |
| Ellipse | <img src="icons/applications/PiCircleBold.svg" width="20" /> | Drag to draw; hold Shift for a circle |
| Diamond | <img src="icons/applications/PiDiamondBold.svg" width="20" /> | Drag to draw |
| Line | <img src="icons/applications/PiLineSegmentBold.svg" width="20" /> | Drag to draw; hold Shift for 45° steps; ends snap to shapes |
| Arrow | <img src="icons/applications/PiArrowUpRightBold.svg" width="20" /> | Like Line, with arrow heads |
| Text | <img src="icons/applications/PiTextTBold.svg" width="20" /> | Click to place a text box and type |

**Panel**, along the top of the drawing:

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Undo | Button | <img src="icons/applications/MdUndo.svg" width="20" /> | Undo your last change |
| Redo | Button | <img src="icons/applications/MdRedo.svg" width="20" /> | Redo your last undone change |
| Line colour | Menu | | Colour of lines and text, for the selection and the next shapes |
| Fill colour | Menu | | Fill of shapes, or no fill |
| Size | Buttons | | Small, Medium or Large lines and text |
| Arrow heads | Menu | <img src="icons/applications/MdCallMade.svg" width="20" /> | Arrow or dot at each end |
| Group / Ungroup | Buttons | <img src="icons/applications/BsBoundingBox.svg" width="20" /> <img src="icons/applications/BsBoundingBoxCircles.svg" width="20" /> | Group the selected shapes so they move together, or ungroup them |
| Arrange | Menu | <img src="icons/applications/MdFlipToFront.svg" width="20" /> | Bring to front, bring forward, send backward, send to back; align two or more shapes left, centre, right, top, middle or bottom |
| Delete | Button | <img src="icons/applications/MdDelete.svg" width="20" /> | Delete the selected shapes |
| Zoom | Buttons | <img src="icons/applications/MdZoomOut.svg" width="20" /> <img src="icons/applications/MdZoomIn.svg" width="20" /> <img src="icons/applications/MdFitScreen.svg" width="20" /> | Zoom out, zoom in, fit the whole drawing; the percentage button returns to 100% |
| Grid | Toggle | <img src="icons/applications/MdGridOn.svg" width="20" /> | Show or hide a dotted grid, whose spacing adapts to the zoom (not exported) |

**Toolbar**, the SAGE3 app toolbar shown when the app is selected:

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Download as SVG / PNG | Buttons | <img src="icons/applications/BsFiletypeSvg.svg" width="20" /> <img src="icons/applications/BsFiletypePng.svg" width="20" /> | Download the drawing, or the selection |
| Open as image | Button | <img src="icons/applications/MdAddPhotoAlternate.svg" width="20" /> | Upload the drawing (or the selection) as a PNG and open it in an ImageViewer to the right of the drawing, linked to it |
| Save to Asset Manager | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Upload the drawing as a `.png` or `.svg` file |

---

## ImageViewer

> *Opens automatically when an image is uploaded to the board.*

Displays uploaded images in common formats (JPEG, PNG, etc.). After uploading, images are scaled to multiple resolutions and converted to WebP for fast display. The viewer dynamically selects the best resolution based on window size, display DPI, and board zoom level. The original file is preserved for download. Supports AI-generated annotation overlays when available.

Select one or more images and choose **Open in Chat** to ask the AI about them — describe, compare, caption, extract keywords, or filter/select images by content. See [Chat → Images](#images) for details.

<!-- TODO: Screenshot of ImageViewer app -->
![ImageViewer](images/applications/applications_imageviewer.jpeg)

<!-- TODO: Screenshot of ImageViewer toolbar -->
![ImageViewerToolbar](images/applications/applications_imageviewer_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Download Image | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original image file |
| Annotations | Toggle | <img src="icons/applications/HiPencilAlt.svg" width="20" /> | Toggle AI-generated annotation boxes (when available) |

---

## Map

An interactive map powered by MapGL. Navigate by panning and zooming with the mouse or keyboard. Navigation is synchronized across all users so everyone sees the same view. Switch between street and satellite views, search for locations by address, and overlay GeoJSON or GeoTIFF data layers from uploaded assets.

<!-- TODO: Screenshot of Map app -->
![Map](images/applications/applications_map.jpeg)

<!-- TODO: Screenshot of Map toolbar -->
![MapToolbar](images/applications/applications_map_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Address Search | Text Input | | Search for a place or address to center the map |
| Street Map | Button | <img src="icons/applications/MdMap.svg" width="20" /> | Switch to the OpenStreetMap base layer |
| Satellite Map | Button | <img src="icons/applications/MdTerrain.svg" width="20" /> | Switch to the satellite imagery base layer |
| Add Layer | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Overlay GeoJSON or GeoTIFF data from the asset manager |

---

## Mermaid

> *Opens automatically when a Mermaid file (`.mmd`, `.mermaid`) is uploaded to the board.*

Renders diagrams written in the [Mermaid](https://mermaid.js.org) text syntax: flowcharts, sequence, class, state and entity-relationship diagrams, Git graphs, Gantt charts, pie and XY charts, mind maps, timelines, and more. Diagrams are drawn with [pele](https://pele.run) and follow the board's light or dark mode.

![Mermaid](images/applications/applications_mermaid.jpeg)

*Sequence diagram, Git graph, flowchart, XY chart, entity-relationship and class diagrams.*

You can also create a diagram without a file:

- **From a CodeEditor:** set the language to **Mermaid** and click **Preview** <img src="icons/applications/MdSlideshow.svg" width="20" />. The diagram opens next to the editor and updates as you edit.
- **From Chat:** when SAGE answers with a Mermaid code block, click **Open in App** in the block's header (see [Chat](#chat)).

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Edit in Code Editor | Button | <img src="icons/applications/MdEdit.svg" width="20" /> | Opens the diagram code in a CodeEditor next to the diagram, which then updates as you edit. If an editor is already linked, selects it |
| Download Mermaid File | Button | <img src="icons/applications/PiGraph.svg" width="20" /> | Download the diagram code as a `.mmd` file |
| Download as SVG | Button | <img src="icons/applications/BsFiletypeSvg.svg" width="20" /> | Download the rendered diagram as an `.svg` image |

---

## Notepad

A collaborative rich-text editor for writing formatted documents together in real time. Supports text styling (bold, italic, underline, strikethrough), font sizes, colors, alignment, and lists. Edits from all users are merged seamlessly. The finished document can be downloaded as an HTML file.

<!-- TODO: Screenshot of Notepad app -->
![Notepad](images/applications/applications_notepad.jpeg)

<!-- TODO: Screenshot of Notepad toolbar -->
![NotepadToolbar](images/applications/applications_notepad_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Bold | Toggle | | Toggle bold formatting |
| Italic | Toggle | | Toggle italic formatting |
| Underline | Toggle | | Toggle underline formatting |
| Strikethrough | Toggle | | Toggle strikethrough formatting |
| Font Size | Dropdown | | Select text size: Small, Medium, or Large |
| Font Color | Dropdown | | Change the text color |
| Background Color | Dropdown | | Change the text highlight color |
| Align Left | Button | <img src="icons/applications/MdFormatAlignLeft.svg" width="20" /> | Align text to the left |
| Align Center | Button | <img src="icons/applications/MdFormatAlignCenter.svg" width="20" /> | Center the text |
| Align Right | Button | <img src="icons/applications/MdFormatAlignRight.svg" width="20" /> | Align text to the right |
| Justify | Button | <img src="icons/applications/MdFormatAlignJustify.svg" width="20" /> | Justify the text |
| Bullet List | Toggle | <img src="icons/applications/MdOutlineList.svg" width="20" /> | Toggle bullet list formatting |
| Numbered List | Toggle | <img src="icons/applications/MdOutlineFormatListNumbered.svg" width="20" /> | Toggle numbered list formatting |
| Download as HTML | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Export the document as an `.html` file |
| Reconnect | Button | <img src="icons/applications/MdRefresh.svg" width="20" /> | Re-establish the collaboration connection |

---

## PDFViewer

> *Opens automatically when a PDF is uploaded to the board.*

View PDF documents uploaded to the asset manager. PDFs are processed server-side into images at multiple resolutions for fast display. Navigate through pages, display multiple pages simultaneously to maximize screen space, and download the original PDF.

Select one or more PDFs and choose **Open in Chat** to ask the AI questions about them — summaries, titles and authors, comparisons across papers, and follow-up questions. See [Chat → PDFs](#pdfs) for details.

<!-- TODO: Screenshot of PDFViewer app -->
![PDFViewer](images/applications/applications_pdfviewer.jpeg)

<!-- TODO: Screenshot of PDFViewer toolbar -->
![PDFViewerToolbar](images/applications/applications_pdfviewer_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Remove Page | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the number of visible pages |
| Add Page | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the number of visible pages |
| First Page | Button | <img src="icons/applications/MdSkipPrevious.svg" width="20" /> | Jump to the first page |
| Previous Page | Button | <img src="icons/applications/MdNavigateBefore.svg" width="20" /> | Go to the previous page |
| Next Page | Button | <img src="icons/applications/MdNavigateNext.svg" width="20" /> | Go to the next page |
| Last Page | Button | <img src="icons/applications/MdSkipNext.svg" width="20" /> | Jump to the last page |
| Back 10 | Button | <img src="icons/applications/MdFastRewind.svg" width="20" /> | Jump 10 pages backward |
| Forward 10 | Button | <img src="icons/applications/MdFastForward.svg" width="20" /> | Jump 10 pages forward |
| Download PDF | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original PDF file |

---

## PPTXViewer

> *Opens automatically when a PowerPoint file (.pptx) is uploaded to the board, or when one is opened from the asset manager.*

![PPTXViewer](images/applications/applications_pptxviewer.jpeg)

View PowerPoint presentations uploaded to the asset manager. Slides are rendered directly in the browser, including text, shapes, tables, charts, and images, and the window takes the shape of the slides. The slide on screen is shared: when anyone changes slide, everyone viewing the board follows.

Embedded videos and audio clips play inside their slide. When someone plays or stops a clip, it plays or stops for everyone viewing that slide. Only play and stop are shared, not the position in the clip. A browser may refuse to start a clip with sound until someone has clicked on that page, which can happen on an unattended wall display.

**Thumbnails:** a column of slide thumbnails is shown on the left of the app; click one to go to that slide, for everyone. The thumbnail button in the toolbar hides or shows it. The column is shared like the current slide, so everyone viewing the board sees it open or close.

**Several slides:** the **+** and **−** buttons show more or fewer slides side by side, starting at the current one, like the PDF viewer's pages. The window widens or narrows so the slides keep their size, and the slides on screen are highlighted in the thumbnails. Only the first slide plays its videos and follows its links; the others are pictures of their slides.

**Keyboard:** select the app, then with the pointer over it use **→**, **↓**, **Page Down**, or **Space** for the next slide, **←**, **↑**, or **Page Up** for the previous one, **Home** / **End** or **1** / **0** for the first and last, and **+** / **−** to show more or fewer slides side by side.

Only the newer `.pptx` format is supported. Older `.ppt` files open as an **AssetLink** with a download button. Videos play only in formats the browser supports, in practice MP4 (H.264); Windows Media (`.wmv`) clips and online videos linked from the deck do not play.

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Thumbnails | Button | <img src="icons/applications/MdViewSidebar.svg" width="20" /> | Show or hide the slide thumbnails on the left |
| Show Fewer Slides | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the number of slides shown side by side |
| Show More Slides | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the number of slides shown side by side |
| First Slide | Button | <img src="icons/applications/MdSkipPrevious.svg" width="20" /> | Jump to the first slide |
| Previous Slide | Button | <img src="icons/applications/MdNavigateBefore.svg" width="20" /> | Go to the previous slide |
| Next Slide | Button | <img src="icons/applications/MdNavigateNext.svg" width="20" /> | Go to the next slide |
| Last Slide | Button | <img src="icons/applications/MdSkipNext.svg" width="20" /> | Jump to the last slide |
| Slide counter | Text | | Current slide (or slides) and total, e.g. `3 / 34` or `3–4 / 34` |
| Download Presentation | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original .pptx file |

---

## Poll

Create polls and vote on options in real time. Set a question, add multiple answer choices, and let participants vote. Results are displayed as a horizontal bar graph that updates live as votes come in.

<!-- TODO: Screenshot of Poll app -->
![Poll](images/applications/applications_poll.jpeg)

**Toolbar:** Default toolbar only (Zoom to App, Duplicate, Close).

---

## SageCell

A computational code cell backed by a Jupyter kernel. Write and execute Python, R, or Julia code with results displayed directly in the cell. Supports rich output formats including text, Markdown, images, PDF, HTML, and Plotly visualizations. Cells can be resized, moved, and duplicated for rapid prototyping. Code is synchronized across users. Uses the Monaco editor for a modern coding experience.

<!-- TODO: Screenshot of SageCell app -->
![SageCell](images/applications/applications_sagecell.jpeg)

<!-- TODO: Screenshot of SageCell toolbar -->
![SageCellToolbar](images/applications/applications_sagecell_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Create Kernel | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Create a new Jupyter kernel |
| Select Kernel | Dropdown | <img src="icons/applications/MdArrowDropDown.svg" width="20" /> | Choose an existing kernel (Python, R, Julia) |
| Run | Button | <img src="icons/applications/MdPlayArrow.svg" width="20" /> | Execute the current cell |
| Run All | Button | <img src="icons/applications/VscRunAll.svg" width="20" /> | Execute all SageCell apps on the board |
| Run To Here | Button | <img src="icons/applications/VscRunAbove.svg" width="20" /> | Execute all cells ranked above this one |
| Run From Here | Button | <img src="icons/applications/VscRunBelow.svg" width="20" /> | Execute all cells ranked below this one |
| Stop | Button | <img src="icons/applications/MdStop.svg" width="20" /> | Interrupt the running execution |
| Help | Button | <img src="icons/applications/MdHelp.svg" width="20" /> | Open the SageCell help reference |
| Font Size - | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the font size |
| Font Size + | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the font size |
| Save to Asset Manager | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Upload the code to the asset manager |
| Download | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the code as a `.py`, `.R`, or `.jl` file |

---

## Screenshare

Share your screen or a specific application window with everyone on the board. Each stream appears as its own resizable window on the canvas. Sessions are limited to 6 hours, but a new session can be started immediately.

Screen sharing is started from the **Screenshare panel**, which also lists the shares already on the board, not from the Applications panel. It is available only when the server has screen sharing enabled; otherwise the panel says so.

Several people can share at the same time, and one person can share **up to four** screens or windows at once: pick "Start Sharing", then "Share Another Screen" for each additional one. Your shares are numbered so they can be told apart (for example `Alice #1` and `Alice #2`), and each one is stopped on its own with the stop button next to it in the Screenshare panel, or with **Stop Stream** in the app's toolbar. The panel's start button says "Limit reached (4)" once you have four running.

<!-- TODO: Screenshot of Screenshare app -->
![Screenshare](images/applications/applications_screenshare.jpeg)

<!-- TODO: Screenshot of Screenshare toolbar -->
![ScreenshareToolbar](images/applications/applications_screenshare_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Show stream metrics | Button | <img src="icons/applications/MdSpeed.svg" width="20" /> | Overlay live statistics on the stream: the video layers being sent (resolution, frame rate, bandwidth) or received, and whether the encoder is limited by CPU or bandwidth. Useful when a stream looks blurry, choppy or blank. The overlay is only shown to you, and stays until you turn it off. |
| Stop Stream | Button | <img src="icons/applications/MdScreenShare.svg" width="20" /> | End the screen sharing session (visible to the stream owner only) |

---

## Stickie

Virtual sticky notes for quick text entry. Choose from multiple colors, resize the note, and adjust the font size. Notes can be locked to prevent editing by other users. Content can be saved or downloaded as Markdown. Uploading a `.md` file from the asset manager will open it as a new Stickie.

The text is Markdown, shown as a live preview: headings, bold and italic text, lists, task lists (`- [ ]`), quotes, links and code are rendered, and only the line where your cursor is shows the raw Markdown characters. When nobody is editing a note, the whole note is rendered. Several people can type in the same note at once; their cursors and selections are shown in their colors. Undo and redo (Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z) only affect your own changes. Press Escape to leave the note and Shift-Tab to open another note to the right.

<!-- TODO: Screenshot of Stickie app -->
![Stickie](images/applications/applications_stickie.jpeg)

<!-- TODO: Screenshot of Stickie toolbar -->
![StickieToolbar](images/applications/applications_stickie_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Font Size - | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the font size |
| Font Size + | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the font size |
| Lock / Unlock | Toggle | <img src="icons/applications/MdLock.svg" width="20" /> <img src="icons/applications/MdLockOpen.svg" width="20" /> | Prevent or allow editing by other users (owner only) |
| Color | Color Picker | <img src="icons/applications/MdStickyNote2.svg" width="20" /> | Change the stickie color |
| Save to Asset Manager | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Upload the note as a `.md` file |
| Download as Markdown | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the note as a `.md` file |

---

## Timer

A countdown timer synchronized across all users. Set a duration, then start, pause, or reset the timer. Changes are reflected immediately for all participants. Useful for timeboxing activities, presentations, or group exercises. Multiple timers can run simultaneously.

<!-- TODO: Screenshot of Timer app -->
![Timer](images/applications/applications_timer.jpeg)

**Toolbar:** Default toolbar only (Zoom to App, Duplicate, Close).

---

## VideoViewer

> *Opens automatically when a video is uploaded to the board.*

Play web-compatible video files (MP4 preferred). Playback position is synchronized across users on a best-effort basis. Videos are muted by default to prevent audio feedback. You can capture a frame as a screenshot, which creates a new ImageViewer on the board.

<!-- TODO: Screenshot of VideoViewer app -->
![VideoViewer](images/applications/applications_videoviewer.jpeg)

<!-- TODO: Screenshot of VideoViewer toolbar -->
![VideoViewerToolbar](images/applications/applications_videoviewer_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Play / Pause | Toggle | <img src="icons/applications/MdPlayArrow.svg" width="20" /> <img src="icons/applications/MdPause.svg" width="20" /> | Control playback |
| Loop | Toggle | <img src="icons/applications/MdLoop.svg" width="20" /> | Toggle looping |
| Mute / Unmute | Toggle | <img src="icons/applications/MdVolumeOff.svg" width="20" /> <img src="icons/applications/MdVolumeUp.svg" width="20" /> | Toggle audio |
| Seek | Slider | <img src="icons/applications/MdGraphicEq.svg" width="20" /> | Scrub through the video with time display |
| Download Video | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download the original video file |
| Screenshot | Button | <img src="icons/applications/MdScreenshotMonitor.svg" width="20" /> | Capture the current frame as an image on the board |
| Info | Button | <img src="icons/applications/MdInfoOutline.svg" width="20" /> | View file metadata |

---

## WebpageLink

Paste a URL onto the board to create a WebpageLink. It fetches and displays metadata from the URL (title, description, and preview image), giving you context about the linked content. From there, you can open the page in a Webview on the board, in your system browser, or copy the URL.

<!-- TODO: Screenshot of WebpageLink app -->
![WebpageLink](images/applications/applications_webpagelink.jpeg)

<!-- TODO: Screenshot of WebpageLink toolbar -->
![WebpageLinkToolbar](images/applications/applications_webpagelink_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Open in SAGE3 | Button | <img src="icons/applications/MdWeb.svg" width="20" /> | Open the URL in a new Webview app on the board |
| Stream Webview | Button | <img src="icons/applications/MdViewSidebar.svg" width="20" /> | Stream the webview content (Electron client) |
| Open in Desktop | Button | <img src="icons/applications/MdDesktopMac.svg" width="20" /> | Open the URL in your system browser |
| Copy URL | Button | <img src="icons/applications/MdCopyAll.svg" width="20" /> | Copy the URL to your clipboard |
| Save to Asset Manager | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Save the link as a `.url` file |
| Download Link | Button | <img src="icons/applications/MdFileDownload.svg" width="20" /> | Download as a `.url` file |

---

## Webview

An embedded web browser within the board. Enter any URL to load a web page directly on the canvas. Navigation (back, forward, URL changes) is synchronized across users, though scroll position is local to each user. Webviews are muted by default. Hold `Ctrl` (or `Cmd` on Mac) and click a link to open it in a new Webview. Best used with public content such as dashboards, documentation, or Google Docs.

<!-- TODO: Screenshot of Webview app -->
![Webview](images/applications/applications_webview.jpeg)

**Toolbar (Electron client):**

<!-- TODO: Screenshot of Webview toolbar -->
![WebviewToolbar](images/applications/applications_webview_toolbar.jpeg)

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Back | Button | <img src="icons/applications/MdArrowBack.svg" width="20" /> | Navigate back |
| Forward | Button | <img src="icons/applications/MdArrowForward.svg" width="20" /> | Navigate forward |
| Reload | Button | <img src="icons/applications/MdRefresh.svg" width="20" /> | Refresh the current page |
| URL Bar | Text Input | | View or change the current URL |
| Revert to Shared URL | Button | <img src="icons/applications/MdCallReceived.svg" width="20" /> | Reset to the URL shared with all users |
| Update Shared URL | Button | <img src="icons/applications/MdCallMade.svg" width="20" /> | Push your current URL to all users |
| Zoom In | Button | <img src="icons/applications/MdAdd.svg" width="20" /> | Increase the page zoom level |
| Zoom Out | Button | <img src="icons/applications/MdRemove.svg" width="20" /> | Decrease the page zoom level |
| Mute | Toggle | <img src="icons/applications/MdVolumeOff.svg" width="20" /> | Toggle audio |
| Save URL | Button | <img src="icons/applications/MdCloudUpload.svg" width="20" /> | Save the URL to the asset manager |
| Copy URL | Button | <img src="icons/applications/MdCopyAll.svg" width="20" /> | Copy the URL to your clipboard |
| Open in Desktop | Button | <img src="icons/applications/MdOpenInNew.svg" width="20" /> | Open the URL in your system browser |

**Toolbar (Web browser client):**

| Name | Type | Icon | Description |
|------|------|------|-------------|
| Open | Button | <img src="icons/applications/MdOpenInNew.svg" width="20" /> | Open the URL in a new browser tab |
| Copy URL | Button | <img src="icons/applications/MdCopyAll.svg" width="20" /> | Copy the URL to your clipboard |
