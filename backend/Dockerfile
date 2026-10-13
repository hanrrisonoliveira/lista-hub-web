FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run db:generate
COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
COPY tests ./tests
EXPOSE 3000
CMD ["sh", "-c", "npm run db:generate && npm run db:deploy && npm run dev"]
