---
name: Replit workflow port detection
description: How Replit workflow runner detects open ports for artifact-managed workflows
---

## The rule

The Replit workflow runner for **artifact-managed workflows** (those created via `createArtifact`) can only detect ports that are listed in `.replit`'s `[[ports]]` section. Ports NOT listed there will never be detected, causing a `DIDNT_OPEN_A_PORT` timeout after 120 seconds — even if the process IS genuinely listening on that port.

**Why:** The workflow runner appears to use the `.replit` port registrations for detection rather than a general TCP scan. Auto-assigned artifact ports (e.g. 21227) are often NOT in `.replit`, causing persistent failures.

**How to apply:** When an artifact-managed workflow fails with "didn't open port X", check `.replit` `[[ports]]`. If the port isn't listed there, switch the artifact to use a port that IS listed. As of this project: 8080 (api-server), 8081 (main web). Change the artifact's `localPort` and `[services.env] PORT` via `verifyAndReplaceArtifactToml`.

## Workaround applied in this project

- tb-maroc originally auto-assigned port 21227 → not in `.replit` → always failed
- Tried ports 5173, 3000 → also not in `.replit` → still failed
- Switched to port 8081 (IS in `.replit` as `externalPort = 80`) → workflow detected immediately
- The dev script was also changed to a Node.js build+serve approach (`dev-server.mjs`) for extra reliability, though the port registration was the real fix

## Dev script approach

`artifacts/tb-maroc/dev-server.mjs` — Node.js script that:
1. Runs `vite build` (initial full build ~7s)
2. Starts Node.js HTTP server on PORT immediately
3. Starts `vite build --watch` for incremental rebuilds on file changes

This is a static serve + watch approach (no HMR), but reliably opens the port in a way the workflow runner detects.
