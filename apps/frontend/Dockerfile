FROM node:22-alpine AS build
WORKDIR /app

COPY package.json ./
COPY apps/frontend/package.json apps/frontend/package.json
RUN npm install

COPY . .
RUN npm run build --workspace @agrovision/frontend

FROM nginx:1.27-alpine
COPY --from=build /app/apps/frontend/dist/agrovision-frontend/browser /usr/share/nginx/html
EXPOSE 80
