#!/bin/bash
# Teste "como um aluno no iPhone" (7/dez/2026): sobe um Supabase falso (login e
# banco em memória, só dados inventados) e o site local com o mesmo api/index.js
# da produção, e roda o roteiro no Chromium com o perfil iPhone 13 do Playwright.
# Uso (da raiz do repositório): bash scripts/teste-aluno/rodar.sh [pasta-dos-prints]
# Não é o Safari de verdade: notch, rolagem elástica e áudio do iOS ficam de fora.
# Sem OPENAI_API_KEY, as rotas de IA e voz respondem 503 (esperado aqui).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="${1:-$DIR/prints}"
SB_PORT=54321; WEB_PORT=8792
mkdir -p "$OUT"
FAKE_SB_PORT=$SB_PORT node "$DIR/fake-supabase.js" > "$OUT/fake.out" 2>&1 & SB_PID=$!
PORT=$WEB_PORT SUPABASE_URL=http://127.0.0.1:$SB_PORT SUPABASE_PUBLISHABLE_KEY=dev SUPABASE_SECRET_KEY=dev \
  node scripts/dev-server.js > "$OUT/dev.out" 2>&1 & WEB_PID=$!
trap 'kill $SB_PID $WEB_PID 2>/dev/null' EXIT
sleep 3
node "$DIR/roteiro.js" "http://127.0.0.1:$WEB_PORT" "$OUT"
node "$DIR/licao.js" "http://127.0.0.1:$WEB_PORT" "$OUT" 20
echo "Prints e resultados em $OUT"
