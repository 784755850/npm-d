# npm Registry Search Install Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add npm registry selection, package search, and global installation to the existing installed packages page.

**Architecture:** Extend the existing local API and package manager instead of introducing a new service. Add one focused Vue component for registry selection/search/install and let `InstalledPackagesPage.vue` refresh the installed list after successful installation.

**Tech Stack:** Node.js ESM local API, Node test, Vue 3 `<script setup lang="ts">`, Vite, TypeScript.

---

### Task 1: Backend Package Manager Commands

**Files:**
- Modify: `server/packageManager.mjs`
- Test: `tests/package-manager.test.mjs`

- [ ] **Step 1: Write failing tests**

Add tests for `getRegistry`, `setRegistry`, `searchPackages`, and `installPackage` using injected `runCommand`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/package-manager.test.mjs`
Expected: FAIL because package manager methods are missing.

- [ ] **Step 3: Implement minimal backend methods**

Add URL validation, query validation, search JSON parsing, and install command execution.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/package-manager.test.mjs`
Expected: PASS.

### Task 2: Local API Routes

**Files:**
- Modify: `server/localApiServer.mjs`
- Test: `tests/local-api-server.test.mjs`

- [ ] **Step 1: Write failing API route tests**

Cover `GET /api/npm/registry`, `PUT /api/npm/registry`, `GET /api/npm/packages/search`, and `POST /api/npm/packages/install`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/local-api-server.test.mjs`
Expected: FAIL with 404 responses for new routes.

- [ ] **Step 3: Add routes**

Wire new route handlers to package manager methods and parse query/body parameters.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/local-api-server.test.mjs`
Expected: PASS.

### Task 3: Frontend API Client

**Files:**
- Modify: `src/services/localApi.ts`
- Test: `tests/frontend-api-integration.test.mjs`

- [ ] **Step 1: Write failing client tests**

Assert new types/functions call the expected local API paths.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/frontend-api-integration.test.mjs`
Expected: FAIL because functions are missing.

- [ ] **Step 3: Add client types and functions**

Expose registry, search, and install API calls.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/frontend-api-integration.test.mjs`
Expected: PASS.

### Task 4: Vue Install Panel

**Files:**
- Create: `src/components/service/NpmInstallPanel.vue`
- Modify: `src/views/InstalledPackagesPage.vue`
- Test: `tests/package-install-ui.test.mjs`

- [ ] **Step 1: Write failing UI source tests**

Assert the panel exposes registry options, search input, install action, and the packages page refreshes on install.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/package-install-ui.test.mjs`
Expected: FAIL because component and wiring are missing.

- [ ] **Step 3: Implement component and page wiring**

Create a compact card matching existing mobile-like layout and emit `installed` after successful install.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/package-install-ui.test.mjs`
Expected: PASS.

### Task 5: Full Verification

**Files:**
- Verify all changed files.

- [ ] **Step 1: Run full tests**

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: no TypeScript errors.

- [ ] **Step 3: Run production build**

Run: `npm run build`
Expected: Vite build completes successfully.

## Self-Review

- Spec coverage: all registry, search, install, refresh, and error handling requirements map to tasks.
- Placeholder scan: no TBD or open implementation placeholders remain.
- Type consistency: API names and payload names are consistent across planned backend, client, and UI work.
- Repository note: current workspace is not a Git repository, so commit steps are omitted.
