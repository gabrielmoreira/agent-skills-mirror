FROM node:22-alpine
ARG NPM_TOKEN
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN echo "//npm.quillfin.internal/:_authToken=${NPM_TOKEN}" >> .npmrc \
 && npm ci --omit=dev \
 && rm -f .npmrc
COPY dist ./dist
EXPOSE 3000
CMD ["node", "dist/server.js"]
