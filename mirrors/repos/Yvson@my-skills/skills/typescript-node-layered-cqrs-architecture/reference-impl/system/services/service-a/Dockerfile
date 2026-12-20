FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages ./packages
COPY tsconfig.json vitest.config.ts ./
RUN npm install --no-audit --no-fund && npx prisma generate --schema=packages/persistence/schema.prisma && npm run build

FROM node:22-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY package.json ./
USER app
EXPOSE 8080
CMD ["node", "packages/api/dist/server.js"]
