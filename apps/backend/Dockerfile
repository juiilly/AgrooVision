FROM node:22-alpine
WORKDIR /app

COPY package.json ./
COPY apps/backend/package.json apps/backend/package.json
RUN npm install

COPY . .
EXPOSE 4000
CMD ["npm", "run", "start", "--workspace", "@agrovision/backend"]
