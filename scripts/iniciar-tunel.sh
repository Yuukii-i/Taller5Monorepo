#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-${PORT:-3000}}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_FILE="$REPO_ROOT/tunel.log"
URL_FILE="$REPO_ROOT/tunel-url.txt"
CF_PID=""

limpiar() {
    if [[ -n "$CF_PID" ]] && kill -0 "$CF_PID" 2>/dev/null; then
        kill "$CF_PID" 2>/dev/null || true
        wait "$CF_PID" 2>/dev/null || true
    fi
}

trap limpiar EXIT INT TERM

if ! command -v cloudflared >/dev/null 2>&1; then
    echo "Error: no se encontro cloudflared en el PATH." >&2
    echo "Instalelo antes de continuar (en Windows: winget install --id Cloudflare.cloudflared)." >&2
    exit 1
fi

HEALTH_URL="http://localhost:${PORT}/health"
if command -v curl >/dev/null 2>&1; then
    if ! curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
        echo "Advertencia: el servidor local no responde en ${HEALTH_URL}. El tunel se iniciara de todos modos." >&2
    fi
fi

rm -f "$LOG_FILE"
echo "Iniciando tunel rapido hacia http://localhost:${PORT} ..."

cloudflared tunnel --no-autoupdate --url "http://localhost:${PORT}" >"$LOG_FILE" 2>&1 &
CF_PID=$!

PUBLIC_URL=""
for _ in $(seq 1 120); do
    if ! kill -0 "$CF_PID" 2>/dev/null; then
        break
    fi

    if [[ -f "$LOG_FILE" ]]; then
        PUBLIC_URL="$(grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG_FILE" | head -n 1 || true)"
        if [[ -n "$PUBLIC_URL" ]]; then
            break
        fi
    fi

    sleep 0.5
done

if [[ -z "$PUBLIC_URL" ]]; then
    echo "Error: no se pudo obtener la URL publica del tunel en 60 segundos." >&2
    if [[ -f "$LOG_FILE" ]]; then
        echo "Ultimas 20 lineas de tunel.log:" >&2
        tail -n 20 "$LOG_FILE" >&2
    fi
    exit 1
fi

printf '%s\n' "$PUBLIC_URL" >"$URL_FILE"

echo ""
echo "============================================================"
echo "  TUNEL PUBLICO ACTIVO"
echo "============================================================"
echo "  URL publica:            ${PUBLIC_URL}"
echo "  URL para el docente:    ${PUBLIC_URL}/sensor-data"
echo "  URL del panel web:      ${PUBLIC_URL}/"
echo "------------------------------------------------------------"
echo "  No cierre esta ventana: si el tunel se reinicia, la URL cambia."
echo "  Presione Ctrl+C para detener el tunel."
echo "============================================================"
echo ""

wait "$CF_PID"
