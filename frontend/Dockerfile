FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5173

# Vite required the host flag to expose the port correctly when running from a Docker container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
