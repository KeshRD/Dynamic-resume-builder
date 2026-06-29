FROM node:18-slim

# Puppeteer එකට Linux ඇතුලේ Chrome දුවවන්න ඕන කරන සියලුම Libraries ඉන්ස්ටෝල් කිරීම
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    ca-certificates \
    procps \
    libxss1 \
    libasound2 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libgdk-pixbuf2.0-0 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxtst6 \
    fonts-liberation \
    libnss3 \
    lsb-release \
    xdg-utils \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# ⚠️ Permission Issues අයින් කරන්න Puppeteer Cache එක ඇප් ෆෝල්ඩරය ඇතුලටම සෙට් කිරීම
ENV PUPPETEER_CACHE_DIR=/app/.puppeteer_cache

WORKDIR /app

# Package ෆයිල්ස් කොපි කිරීම
COPY backend/package*.json ./backend/

# Dependencies ඉන්ස්ටෝල් කිරීම
WORKDIR /app/backend
RUN npm install

# මුළු ප්‍රොජෙක්ට් එකම Container එක ඇතුලට කොපි කිරීම
WORKDIR /app
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Hugging Face එක ඉල්ලන 7860 පෝට් එක දීම
EXPOSE 7860

WORKDIR /app/backend
CMD ["node", "index.js"]