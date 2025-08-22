# syntax=docker/dockerfile:1
FROM node:20-alpine as base
WORKDIR /app
COPY package.json pnpm-lock.yaml* ../
COPY ../../pnpm-workspace.yaml ../../turbo.json ../../package.json ./

RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base as deps
COPY . .
RUN pnpm install --frozen-lockfile || pnpm install

FROM deps as build
RUN pnpm prisma:generate
RUN pnpm build

FROM node:20-alpine as prod
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY prisma ./prisma
COPY package.json .
CMD ["node", "dist/main.js"]

