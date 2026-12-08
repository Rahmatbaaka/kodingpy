FROM node:20-bookworm-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python-is-python3 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

RUN mkdir -p temp && chmod -R 777 temp

ENV PORT=7860
EXPOSE 7860

CMD ["npm", "start"]