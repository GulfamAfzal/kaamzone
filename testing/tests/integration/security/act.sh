#!/usr/bin/env bash
# RUN-101 helper: call a Next.js server action over raw HTTP, the way the browser does.
# usage: act.sh <jar|-> <action-id> <page-path> [--form-string 1_field=value | -F 1_file=@path;type=image/png ...]
# Fields of the FormData argument are prefixed "1_" and must come before field 0 (the argument list).
jar=$1; id=$2; page=$3; shift 3
cj=(); [ "$jar" != "-" ] && cj=(-b "$jar" -c "$jar")
curl -s "${cj[@]}" -X POST "http://localhost:3041$page" -H "Next-Action: $id" -H 'Accept: text/x-component' \
  "$@" --form-string '0=["$undefined","$K1"]' -D /dev/stderr | grep -v '^[0-9a-f]*:D{' | tail -n 3
