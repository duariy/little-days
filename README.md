# Little Days

A web app that saves a day out, stop by stop, and turns it into a photobooth strip for an Instagram story or post.

**[Try Little Days](https://duariy.github.io/little-days/)**

## What it does

- Add a stop with a place, a note, and a photo or video. Stops without either get a paper cut-out drawing.
- Choose a type for each stop: café, matcha, food, walk, shopping, other, or one you create.
- Edit, remove or reorder stops and watch the strip update.
- Watch videos play inside the strip.
- Choose a size: Instagram story (1080 × 1920), Instagram post (1080 × 1350) or just the strip. Longer days split into two or three strips side by side.
- Style it: paper and background colours, black and white or warm photos, a title, and which text to show.
- Drag photos inside their frames, or zoom in, to choose which part shows.
- Share it from the phone's share menu, where supported.
- Download the strip as a picture, or as a silent video of up to 10 seconds.
- Look back at past days.

## Privacy

Days, photos and videos are saved only in your browser and are never uploaded. They don't sync between devices, and clearing the browser's data erases them. The page loads its fonts from Google Fonts.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

## Files

- `index.html`, `style.css`: the page and its look
- `app.js`: the screens, form and buttons
- `strip.js`: draws the photobooth strip on a canvas
- `store.js`: saves days in the browser with IndexedDB
