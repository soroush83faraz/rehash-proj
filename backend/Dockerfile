FROM node:22

WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy entire code
COPY . .

# Generate Prisma Client
RUN npx prisma generate


EXPOSE 3004

CMD ["npm", "run", "start"]
