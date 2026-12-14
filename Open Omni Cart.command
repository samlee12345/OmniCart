#!/bin/zsh
cd "${0:A:h}" || exit 1
if curl -fsS http://127.0.0.1:8765/ | grep -q '<title>Omni Cart</title>'; then
    open http://127.0.0.1:8765/
    exit 0
fi
export PATH="/Library/Frameworks/Python.framework/Versions/3.14/bin:/opt/homebrew/bin:$PATH"
python3 server.py &
cartpid=$!
trap 'kill "$cartpid" 2>/dev/null' EXIT
for n in {1..60}; do
    if curl -fsS http://127.0.0.1:8765/ 2>/dev/null | grep -q '<title>Omni Cart</title>'; then
        open http://127.0.0.1:8765/
        break
    fi
    sleep 1
done
wait "$cartpid"
