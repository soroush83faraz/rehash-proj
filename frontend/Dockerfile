FROM node:22

WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm install 

# Copy full project
COPY . .

# Build Next.js app
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
