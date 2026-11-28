FROM node:24-alpine AS build
WORKDIR /app
COPY package.json build.mjs index.html styles.css app.js ./
COPY public ./public
RUN node build.mjs

FROM node:24-alpine AS runtime
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node server.mjs ./server.mjs
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
