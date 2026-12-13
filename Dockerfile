FROM node:24-alpine AS web
WORKDIR /web
COPY package*.json ./
RUN npm ci
ARG PUBLIC_SITE_URL
COPY seo seo
COPY src src
COPY public public
COPY index.html vite.config.ts ./
RUN npm run build

FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr espeak-ng ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend backend
COPY alembic.ini ./
COPY --from=web /web/dist ./dist
RUN useradd --create-home prism && mkdir -p /data && chown prism /data
USER prism
ENV DATABASE_URL=sqlite:////data/prism.sqlite
EXPOSE 8000
CMD ["sh","-c","python -m alembic upgrade head && exec uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
