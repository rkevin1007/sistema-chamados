# API FastAPI
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /srv

# As dependências vêm antes do código: enquanto o requirements.txt não mudar,
# o Docker reaproveita esta camada e o build fica rápido.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY alembic.ini .
COPY migrations ./migrations
COPY app ./app
COPY docker/iniciar-api.sh ./iniciar-api.sh

# Roda sem privilégios de administrador dentro do container.
RUN useradd --system --no-create-home api
USER api

EXPOSE 8000
CMD ["sh", "./iniciar-api.sh"]
