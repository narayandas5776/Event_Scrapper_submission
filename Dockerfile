# Use Puppeteer-ready image
FROM ghcr.io/puppeteer/puppeteer:latest

# 1. Switch to root user to allow installation
USER root

WORKDIR /app

# 2. Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# 3. Copy the rest of the code
COPY . .

# 4. (Optional) Fix permissions so the app can write the Excel file
RUN chown -R pptruser:pptruser /app

# 5. Run the app
CMD ["node", "index.js", "--cron"]