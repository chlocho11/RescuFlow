FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/opt/rescuflow/ai-service
WORKDIR /opt/rescuflow

# Explicit copies only: no repository credentials, .env, fixtures or uploads.
COPY ai-service/pyproject.toml ai-service/pyproject.toml
COPY ai-service/app ai-service/app
RUN python -m pip install --no-cache-dir ./ai-service \
    && groupadd --gid 10001 rescuflow \
    && useradd --uid 10001 --gid 10001 --no-create-home rescuflow \
    && mkdir -p /var/lib/rescuflow \
    && chown 10001:10001 /var/lib/rescuflow

# Existing approved manual observation snapshots retain their real timestamps.
# This image does not fetch JPS data or invent fresh monitoring evidence.
COPY scripts/ai-local-evidence.py scripts/ai-local-evidence.py
COPY supabase/functions/_shared/homeAreas.ts supabase/functions/_shared/homeAreas.ts
COPY user-web/src/components/maps/selangorJpsStations.json user-web/src/components/maps/selangorJpsStations.json
COPY user-web/src/components/maps/jpsRainfallStations.json user-web/src/components/maps/jpsRainfallStations.json
COPY user-web/public/data/jps-water-levels.json user-web/public/data/jps-water-levels.json
COPY user-web/public/data/jps-rainfall.json user-web/public/data/jps-rainfall.json

USER 10001:10001
ENTRYPOINT ["python", "-m", "app.continuous_worker"]
CMD ["--check"]
