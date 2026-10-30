FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8080

RUN apt-get update \
 && apt-get install -y --no-install-recommends libglib2.0-0 libgomp1 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY pyproject.toml README.md ./
COPY parchi_extraction ./parchi_extraction
RUN pip install . \
 && pip uninstall -y opencv-python \
 && pip install --force-reinstall --no-deps "$(pip freeze | grep -i '^opencv-python-headless==')" \
 && python -c "from parchi_extraction.lanes.photo import engine; engine()"

RUN useradd --create-home --uid 1000 reader
USER reader

EXPOSE 8080

CMD ["sh", "-c", "exec uvicorn parchi_extraction.service:app --host 0.0.0.0 --port ${PORT} --workers 1 --no-access-log"]
