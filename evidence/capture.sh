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
  207)
    node impact.cjs "$mode"
    cp frames/*/*.json proof/
    cp frames/*/*-impact.png frames/*/*-release.png proof/
    ;;
  208)
    node fall.cjs "$mode" proof
    exit 0
    ;;
  209)
    node yard.cjs "$mode" frames
    mv frames/*.mp4 frames/*.json proof/
    mv "frames/$mode" proof/stills
    exit 0
    ;;
  210)
    node gesture.cjs "$mode" http://127.0.0.1:54203/
    if [[ "$mode" == after ]]; then node first.cjs; fi
    for motion in '' 'calm-'; do
      dir="frames/210-$mode${motion:+-calm}"
      mkdir -p "$dir"
      n=0
      for picture in frames/"$mode"/"$motion"start-*.png frames/"$mode"/"$motion"finish-*.png; do
        cp "$picture" "$dir/$(printf '%03d' "$n").png"
        n=$((n+1))
      done
    done
    mv "frames/$mode" proof/gallery
    ;;
  219)
    node postcards.cjs "$mode" frames
    mv frames/*.mp4 frames/*.json proof/
    exit 0
    ;;
  211)
    node hiring.cjs "$mode"
    exit 0
    ;;
  212)
    node work.cjs "$mode" 54203
    mv "$mode"/*.mp4 "$mode"/summary.json proof/
    cp -R "$mode" proof/states
    find proof/states -name '*.png' -delete
    exit 0
    ;;
  213)
    node return.cjs "$mode" 54203
    mv "$mode"/*.mp4 "$mode"/*.json proof/
    exit 0
    ;;
  220)
    git rev-parse HEAD^{tree} > proof/tree.txt
    if [[ "$BROWSERS" == chrome ]]; then
      node full.mjs "$mode" 54203
      mv 203/*.mp4 proof/
      VISUAL=1 node joust.cjs "$mode" 54203
    else
      for field in tiltyard midnight bridge grand pigfair; do
        VISUAL=1 ONLY="$field" node joust.cjs "$mode" 54203
      done
    fi
    mv "$mode"/hud proof/
    node recruit.cjs "$mode" 54203
    mv "$mode"/recruit-* proof/
    exit 0
    ;;
  216)
    node siege.cjs "$mode" 54203
    mv "siege-$mode"/*.mp4 "siege-$mode"/*.json proof/
    exit 0
    ;;
  214) node shoot.cjs "$mode";;
  217) node contest.cjs "$mode";;
  215) node melee.cjs "$mode";;
  218) node poem.cjs "$mode";;
esac
for dir in frames/*; do
  if [[ "$issue" -ge 214 || "$issue" == 207 ]]; then fmt='frame-%05d.png'; else fmt='%03d.png'; fi
  rate=20
  if [[ "$issue" == 207 ]]; then rate=25; fi
  ffmpeg -nostdin -loglevel error -y -framerate "$rate" -i "$dir/$fmt" -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "proof/$(basename "$dir").mp4"
done
