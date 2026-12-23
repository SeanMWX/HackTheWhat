FROM node:22-alpine AS build

WORKDIR /app
COPY scripts/ ./scripts/
COPY public/ ./public/
COPY products/ ./products/
RUN node scripts/build.mjs

FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY --from=build /app/dist/ ./dist/

EXPOSE 8011

CMD ["npm", "run", "serve"]
