# HackTheWhat

Static clothing lookbook for the Implicit (003), Afterimage (002) and HackTheWhat (001) tees. Each gallery switches between front and back views, with a matching close-up and model photo for each side. The site also includes a 25-second afterimage experiment. It has no checkout or backend.

Open [the lookbook](http://localhost:8011/), [the collection](http://localhost:8011/#collection), [Implicit](http://localhost:8011/#implicit), [Afterimage](http://localhost:8011/#afterimage) or [HackTheWhat](http://localhost:8011/#hackthewhat).

The full-width carousel opens on 003 and advances every 6.8 seconds. Use the arrows, progress segments, a horizontal swipe or the left and right keys to switch campaigns. The pause button stops automatic transitions. Reduced-motion mode starts with autoplay off.

Collection shows three pieces at a time and moves one piece per swipe, drag, horizontal trackpad gesture or arrow key press. On phones the leading piece sits above two smaller ones. Tap a piece to open its gallery.

## Requirements

- Docker with Compose, or Node.js with npm for local development

## Start With Docker

To start the container or pick up edits to `public/`, rebuild and start it.

```powershell
docker compose up --build -d
```

To update an existing server checkout on `main`, run these commands from the directory containing `compose.yaml`. The Docker image includes the site files, so rebuild it after pulling updates.

```sh
git pull --ff-only origin main &&
docker compose up -d --build &&
docker compose ps
```

The `web` service listens on port 8011. On the server, `curl -fsSI http://127.0.0.1:8011/` should return HTTP 200 once the service is ready.

To stop it, run

```powershell
docker compose down
```

## Local Npm

To work locally, stop the container first to free port 8011. With the local server running, refresh the browser to see file changes.

```powershell
npm ci
npm start
```

## Scripts

```powershell
npm start          # Start the static server on port 8011
npm run dev        # Alias for npm start
npm run docker:up  # Build and start the Docker container in the background
npm run docker:down
```

## Project Structure

```text
public/
  index.html         Lookbook, collection, about and navigation
  styles.css         Typography and responsive layouts
  site.js            Navigation and URL fragments
  carousel.js        Campaign rotation, gestures and playback controls
  collection.js      Single-item movement through the three visible pieces
  swipe.js           Shared pointer, trackpad and keyboard controls
  pieces.js, pieces.css
  experience.js, experience.css
  images/            WebP photos and the original meow.png artwork
  fonts/             Bodoni Moda and Inter Tight with OFL licenses
  htw.png            HTW brand mark and favicon
Dockerfile
compose.yaml
package.json
```

Serve `public/` at the site root. The URL fragments work on a static server without rewrite rules. Portrait phones up to 700px wide use separate campaign images.
