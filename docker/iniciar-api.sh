#!/bin/sh
# Passos executados quando o container da API sobe.
set -e

# Sem JWT_SEGREDO definido, cria um aleatório. Assim nenhum segredo vai para o
# git; o efeito é que os logins expiram quando o container reinicia.
if [ -z "$JWT_SEGREDO" ]; then
  JWT_SEGREDO="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
  export JWT_SEGREDO
fi

echo "Aplicando as migrações..."
alembic upgrade head

if [ "$DADOS_DEMO" = "1" ]; then
  python -m app.seed
fi

# exec: o uvicorn vira o processo principal e recebe o sinal de parada do Docker.
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
