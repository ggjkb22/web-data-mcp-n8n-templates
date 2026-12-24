FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY LICENSE ./
COPY src ./src

ENV NODE_ENV=production
USER node

ENTRYPOINT ["node", "src/index.mjs"]
