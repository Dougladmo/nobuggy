#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
ARQUIVO=.env.vercel
AMBIENTE=${1:-production}
VERCEL="npx --yes vercel@latest"

if [ ! -f "$ARQUIVO" ]; then
  cp .env.example "$ARQUIVO"
  echo "Criei o $ARQUIVO. Preencha os valores e rode de novo."
  exit 1
fi

$VERCEL whoami >/dev/null 2>&1 || $VERCEL login
[ -f .vercel/project.json ] || $VERCEL link

echo "Vão para a Vercel ($AMBIENTE):"
grep -E '^[A-Z_]+=.+' "$ARQUIVO" | while IFS='=' read -r nome valor; do
  echo "  $nome = $(printf '%s' "$valor" | cut -c1-4)…"
done
echo "Vazias, ficam de fora:"
grep -E '^[A-Z_]+=$' "$ARQUIVO" | sed 's/=$//; s/^/  /' || true

printf 'Subir? [s/N] '
read -r resposta
[ "$resposta" = "s" ] || { echo "Nada foi enviado."; exit 0; }

grep -E '^[A-Z_]+=.+' "$ARQUIVO" | while IFS='=' read -r nome valor; do
  $VERCEL env rm "$nome" "$AMBIENTE" --yes </dev/null >/dev/null 2>&1 || true
  printf '%s' "$valor" | $VERCEL env add "$nome" "$AMBIENTE" >/dev/null
  echo "  ok $nome"
done

echo "Pronto. Faça um novo deploy para as envs valerem."
