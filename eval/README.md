# eval

Offline accuracy harness (BUILD_PLAN P4). Not deployed. Reads archived forecasts and ground truth, writes metrics into `web/generated/accuracy/<city>.json` (plus CSV). `eval/` may import from `web/src/lib/*`; nothing in `web/` imports from `eval/`.

Status: empty skeleton (P0-05).
