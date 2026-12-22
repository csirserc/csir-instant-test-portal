#!/bin/sh
set -e
cd "$(dirname "$0")"
mkdir -p data && chown -R 1000:1000 data
podman build -t instant-mcq-portal:latest .
podman rm -f instant-mcq-portal 2>/dev/null || true
podman run -d --name instant-mcq-portal --restart=always -p 3000:3000 \
  -e NODE_ENV=production -e PORT=3000 -e HOST=0.0.0.0 \
  -e DATABASE_PATH=/app/data/portal.db -e UPLOAD_DIR=/app/data/uploads -e ORIGIN=http://172.17.11.19:3000 \
  -v "$(pwd)/data:/app/data:Z" instant-mcq-portal:latest
echo "Deployed: http://172.17.11.19:3000/"
