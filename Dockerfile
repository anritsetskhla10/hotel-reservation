FROM node:24-alpine AS frontend-builder

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build


FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./
COPY --from=frontend-builder /frontend/dist ./frontend_dist

RUN mkdir -p /app/media /app/staticfiles \
    && SECRET_KEY=build-only-placeholder-key-not-used-at-runtime-1234567890 \
       DEBUG=True \
       DB_NAME=placeholder DB_USER=placeholder DB_PASSWORD=placeholder \
       DB_HOST=127.0.0.1 DB_PORT=5432 \
       python manage.py collectstatic --noinput

EXPOSE 8000

CMD ["python", "start.py"]
