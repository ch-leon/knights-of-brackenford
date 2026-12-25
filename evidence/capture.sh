set -euo pipefail
mkdir -p frames proof
issue=$1
mode=$2
./node_modules/.bin/vite --host 127.0.0.1 --port 54203 --strictPort > /tmp/vite.log 2>&1 &
pid=$!
trap 'kill "$pid" || true; wait "$pid" || true' EXIT
curl -sSf --retry 12 --retry-all-errors --retry-delay 1 http://127.0.0.1:54203/ >/dev/null
echo "$issue $mode $(git rev-parse HEAD)" > "proof/$mode.txt"
case "$issue" in
  204|205|206)
    node ride.mjs 54203 "frames/$issue-$mode" clip
    mv frames/*.png proof/
    ;;
  214) node shoot.cjs "$mode";;
  217) node contest.cjs "$mode";;
  215) node melee.cjs "$mode";;
  218) node poem.cjs "$mode";;
esac
for dir in frames/*; do
  if [[ "$issue" -ge 214 ]]; then fmt='frame-%05d.png'; else fmt='%03d.png'; fi
  ffmpeg -nostdin -loglevel error -y -framerate 20 -i "$dir/$fmt" -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "proof/$(basename "$dir").mp4"
done
