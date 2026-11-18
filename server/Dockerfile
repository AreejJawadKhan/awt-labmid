# slim (glibc) rather than alpine so bcrypt's prebuilt binary is used, no compiler needed
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 4000
CMD ["node", "src/index.js"]
