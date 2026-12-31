FROM node:24-bookworm-slim
WORKDIR /app
COPY app/package.json app/game.js app/geography.js app/outline.json app/server.js app/control.js app/protocol.js ./
COPY app/dist ./dist
USER node
CMD ["node","--max-old-space-size=128","server.js"]
