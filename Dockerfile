FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /srv
COPY server/requirements.txt server/
RUN pip install --no-cache-dir -r server/requirements.txt
COPY server/ server/
COPY --from=web /web/dist web/dist
RUN useradd --system app
USER app
# Cloud Run sets PORT.
CMD ["sh", "-c", "exec uvicorn server.app:app_factory --factory --host 0.0.0.0 --port ${PORT:-8080}"]
