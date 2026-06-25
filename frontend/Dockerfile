FROM node:20-slim

WORKDIR /workspace

# Copy dependency configs
COPY package.json package-lock.json* ./

# Install packages
RUN npm ci || npm install

# Copy application source
COPY . .

EXPOSE 5173

# Run Vite dev server exposing all network interfaces
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
