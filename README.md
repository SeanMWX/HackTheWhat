# Hack The What

A tiny static frontend. The project is managed with npm, runs in Docker by default, and can also be started locally with npm.

URL:

<http://localhost:8011>

## Requirements

- Docker
- Docker Compose
- Node.js and npm, for local development

## Start With Docker

Recommended startup path:

```powershell
npm run docker:up
```

Stop the service:

```powershell
npm run docker:down
```

## Local Npm

For local development without Docker:

```powershell
npm install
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
  index.html
  styles.css
  shirt.svg
Dockerfile
compose.yaml
package.json
```

The Docker container also starts the site through `npm start`. The exposed port is `8011`.
