#!/usr/bin/env bash
# Runs both halves of the suite (mocha and Tinytest), server and client.
# Usage: scripts/test.sh <meteor-release>   e.g. scripts/test.sh 2.16
# Needs meteor on PATH and puppeteer and chai installed in node_modules.
set -uo pipefail
cd "$(dirname "$0")/.."
release="$1"
export TZ=Europe/Warsaw # the upstream date cast tests expect Central European midnight
port=3399
status=0

for driver in meteortesting:mocha test-in-console; do
	echo "=== $driver ($release)"
	log=$(mktemp)
	setsid meteor test-packages ./ --release "$release" \
		--driver-package "$driver" --port $port >"$log" 2>&1 &
	server=$!
	for _ in $(seq 360); do
		grep -q 'App running at' "$log" && break
		grep -q 'Build failed\|errors prevented startup\|Exited with code' "$log" && break
		kill -0 $server 2>/dev/null || break
		sleep 5
	done
	if grep -q 'App running at' "$log"; then
		timeout 900 node scripts/browser-runner.cjs "http://localhost:$port/" || status=1
	else
		status=1
	fi
	cat "$log"
	# the server mocha summary does not set the exit code, so read it from the log
	grep -aqE '[0-9]+ failing' "$log" && status=1
	kill -- -$server 2>/dev/null
	wait $server 2>/dev/null
done
echo "RESULT ($release) exit=$status"
exit $status
