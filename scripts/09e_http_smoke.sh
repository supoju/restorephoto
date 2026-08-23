#!/bin/bash
# Stage 09E — real HTTP smoke against the built preview server.
# Per task body, save exit codes + bodies for all required routes
# + ops resources + query-string variants.

PORT=5180
BASE="http://127.0.0.1:$PORT"
OUT=docs/implementation/frontend/evidence/stage-09e/http_smoke.txt
mkdir -p "$(dirname "$OUT")"
echo "Stage 09E HTTP smoke against $BASE" > "$OUT"
echo "Time: $(date -u +%FT%TZ)" >> "$OUT"
echo "" >> "$OUT"

check() {
    local path="$1"
    local expect_status="$2"
    local expect_ct="$3"
    local label="$4"
    echo "--- $label: $path ---" | tee -a "$OUT"
    resp=$(curl -s -i "$BASE$path" 2>&1)
    status_line=$(echo "$resp" | head -1)
    ct_line=$(echo "$resp" | grep -i "^content-type:" | head -1 | tr -d '\r')
    body=$(echo "$resp" | awk 'BEGIN{b=0}/^\r?$/{b=1;next}b{print}')
    echo "$status_line" | tee -a "$OUT"
    echo "$ct_line" | tee -a "$OUT"
    bytes=$(echo -n "$body" | wc -c)
    echo "body bytes: $bytes" | tee -a "$OUT"
    echo "first 100 chars:" | tee -a "$OUT"
    echo "$body" | head -c 100 | tee -a "$OUT"
    echo "" | tee -a "$OUT"
    # Status check
    actual_status=$(echo "$status_line" | grep -oE '[0-9]{3}' | head -1)
    if [ "$actual_status" != "$expect_status" ]; then
        echo "  STATUS MISMATCH: expected $expect_status got $actual_status" | tee -a "$OUT"
    fi
    if [ -n "$expect_ct" ]; then
        actual_ct=$(echo "$ct_line" | sed 's/^.*content-type: *//I' | tr -d '\r' | head -c 30)
        if echo "$actual_ct" | grep -q "$expect_ct"; then
            echo "  CT MATCH: $expect_ct" | tee -a "$OUT"
        else
            echo "  CT MISMATCH: expected $expect_ct got $actual_ct" | tee -a "$OUT"
        fi
    fi
    echo "" | tee -a "$OUT"
}

# Page routes — expect 200 + text/html
for route in / /pricing /privacy /terms /refund /about /contact /faq; do
    check "$route" "200" "text/html" "page"
done

# Ops resources — exact MIME match
check "/robots.txt" "200" "text/plain" "ops"
check "/robots.txt?cache=bust" "200" "text/plain" "ops (qs)"
check "/sitemap.xml" "200" "application/xml" "ops"
check "/sitemap.xml?cache=bust" "200" "application/xml" "ops (qs)"
check "/llms.txt" "200" "text/plain" "ops"
check "/llms.txt?cache=bust" "200" "text/plain" "ops (qs)"

# Forbidden routes — must return noindex 404 shell (status 404)
check "/admin" "404" "" "forbidden"
check "/wp-admin" "404" "" "forbidden"

# Check that legal HTML contains no raw Markdown backticks or §0 strings
echo "--- markdown backtick / §0 leak check ---" | tee -a "$OUT"
for route in /privacy /terms /refund; do
    body=$(curl -s "$BASE$route")
    btcount=$(echo "$body" | grep -o '`' | wc -l)
    echo "  $route : raw backticks in HTML = $btcount" | tee -a "$OUT"
    # Check §0 doc-control strings absent from body
    for keyword in "Last updated:" "Owner of record:" "Authoritative upstream:" "Companion documents:" "Mirror sources:"; do
        cnt=$(echo "$body" | grep -c "$keyword")
        echo "    '$keyword' occurrences = $cnt" | tee -a "$OUT"
    done
    # Check effective_date_placeholder appears (it should — it's the visible footer)
    if echo "$body" | grep -q "pending-Owner-Release-Gate"; then
        echo "    'pending-Owner-Release-Gate' visible on $route : YES" | tee -a "$OUT"
    else
        echo "    'pending-Owner-Release-Gate' visible on $route : NO" | tee -a "$OUT"
    fi
done

# Check that Cache-Control is set on ops resources
echo "" | tee -a "$OUT"
echo "--- cache-control header on ops resources ---" | tee -a "$OUT"
for path in /robots.txt /sitemap.xml /llms.txt; do
    cc=$(curl -s -I "$BASE$path" | grep -i "^cache-control:" | tr -d '\r')
    echo "  $path : $cc" | tee -a "$OUT"
done

echo "" >> "$OUT"
echo "Smoke complete." | tee -a "$OUT"
