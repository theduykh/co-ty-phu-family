FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY index.html *.jsx *.css game.js geography.js terrain.js models.js delta.js sound.js protocol.js outline.json ./
COPY public/portraits ./public/portraits
COPY public/previews ./public/previews
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json server.js game.js geography.js outline.json control.js protocol.js ./
USER node
CMD ["node","--max-old-space-size=192","server.js"]
