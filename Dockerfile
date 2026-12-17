FROM node:20-slim

WORKDIR /app

# Install deps
COPY package*.json ./
RUN npm install

# Copy source
COPY . .

# Build Next.js
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Hugging Face Spaces / container default port
ENV PORT=7860
ENV HOSTNAME=0.0.0.0
EXPOSE 7860

# Push DB schema on boot, then start
CMD ["sh", "-c", "npx drizzle-kit push && npm run start -- -p ${PORT:-7860} -H 0.0.0.0"]
