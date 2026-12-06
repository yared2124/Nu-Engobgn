FROM node:20-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN npm ci
RUN npm run build --workspace @nu/shared && npm exec prisma generate --workspace @nu/api && npm run build --workspace @nu/api

FROM node:20-alpine
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=build /repo .
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]
