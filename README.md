# Little Days

A web app that saves a day out, stop by stop, and turns it into a photobooth strip you can download.

## What it does

- Add a stop with a place, a note, and a photo or video. Stops without either get a paper cut-out drawing.
- Choose a type for each stop: café, matcha, food, walk, shopping, other, or one you create.
- Edit, remove or reorder stops and watch the strip update.
- Watch videos play inside the strip.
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
