# HackTheWhat

Static clothing lookbook for the Afterimage (002) and HackTheWhat (001) tees. Each gallery switches between front and back views, with a matching close-up and model photo for each side. The site also includes a 25-second afterimage experiment. It has no checkout or backend.

Open [the lookbook](http://localhost:8011/), [the collection](http://localhost:8011/#collection), [Afterimage](http://localhost:8011/#afterimage) or [HackTheWhat](http://localhost:8011/#hackthewhat).

## Requirements

- Docker with Compose, or Node.js with npm for local development

## Start With Docker

To start the container or pick up edits to `public/`, rebuild and start it.

```powershell
docker compose up --build -d
```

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
  pieces.js, pieces.css
  experience.js, experience.css
  images/            WebP photos and the original meow.png artwork
  fonts/             Bodoni Moda and Inter Tight with OFL licenses
  htw.png            HTW brand mark and favicon
Dockerfile
compose.yaml
package.json
```

Serve `public/` at the site root. The URL fragments work on a static server without rewrite rules. The desktop and phone layouts use separate campaign images at the 700px breakpoint.
