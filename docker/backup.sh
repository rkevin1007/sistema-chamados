#!/bin/sh
# Backup do banco: um arquivo por dia em /backups, com as fotos junto.
#
#   (sem argumento)       fica no ar e faz um backup quando o último tiver quase 24 horas
#   agora                 faz um backup neste momento
#   listar                mostra os backups guardados
#   restaurar ARQUIVO     troca os dados atuais pelos do backup
set -eu

PASTA=/backups
export MYSQL_PWD="$DB_SENHA" # assim a senha não aparece na lista de processos

inteiro() {
  # Um backup cortado no meio não tem esta última linha.
  case "$(gzip -dc "$1" 2>/dev/null | tail -n 1)" in
    "-- Dump completed"*) return 0 ;;
    *) return 1 ;;
  esac
}

fazer() {
  destino="$PASTA/$DB_NOME-$(date +%Y-%m-%d-%H%M%S).sql.gz"
  # single-transaction: copia tudo como estava em um instante, sem parar o sistema.
  mysqldump --host="$DB_HOST" --user="$DB_USUARIO" --single-transaction --no-tablespaces \
    --set-gtid-purged=OFF --hex-blob --default-character-set=utf8mb4 \
    --databases "$DB_NOME" --add-drop-database | gzip >"$destino.parcial" || true
  if ! inteiro "$destino.parcial"; then
    rm -f "$destino.parcial"
    echo "ERRO: o backup falhou. Os anteriores foram mantidos." >&2
    return 1
  fi
  mv "$destino.parcial" "$destino"
  echo "Backup pronto: $(basename "$destino")"
  # Só apaga os antigos depois de um novo dar certo: nunca fica sem nenhum.
  find "$PASTA" -name "$DB_NOME-*.sql.gz" -mtime "+${BACKUP_DIAS:-7}" -delete
}

restaurar() {
  arquivo="$PASTA/$(basename "$1")"
  if ! inteiro "$arquivo"; then
    echo "ERRO: $(basename "$1") não existe ou está incompleto. Use: listar" >&2
    exit 1
  fi
  echo "Os dados atuais serão trocados pelos de $(basename "$arquivo")."
  printf 'Digite "sim" para continuar: '
  read -r resposta
  [ "$resposta" = "sim" ] || { echo "Nada foi alterado."; exit 1; }
  echo "Guardando uma cópia dos dados atuais antes..."
  fazer
  gzip -dc "$arquivo" | mysql --host="$DB_HOST" --user="$DB_USUARIO" --default-character-set=utf8mb4
  echo "Restaurado."
}

case "${1:-}" in
  agora) fazer ;;
  listar) ls -lh "$PASTA" ;;
  restaurar) restaurar "${2:?informe o arquivo (use: listar)}" ;;
  "")
    trap 'exit 0' TERM INT
    while true; do
      # Conferir a hora do último, em vez de esperar 24 h: funciona mesmo se o
      # computador ficar desligado, e tenta de novo em 10 minutos se falhar.
      if [ -z "$(find "$PASTA" -name "$DB_NOME-*.sql.gz" -mmin -1435)" ]; then
        fazer || true
      fi
      sleep 600 &
      wait $!
    done
    ;;
  *)
    echo "Use: agora, listar ou restaurar ARQUIVO" >&2
    exit 1
    ;;
esac
