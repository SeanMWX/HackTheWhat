FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY public/ ./public/

EXPOSE 8011

CMD ["npm", "start"]
