# Independent Service Pages Implementation Plan

> **For agentic workers:** Execute task-by-task with tests first. Keep changes scoped to frontend information architecture and reuse existing backend APIs.

**Goal:** Split npm service management into independent install, packages, and settings pages so each screen has one clear purpose.

**Architecture:** Keep the existing lightweight page-state router in `App.vue`. Add two views and refactor existing components instead of introducing `vue-router`.

---

### Task 1: Navigation Tests

- [ ] Update tests for `App.vue` page state: `dashboard | install | packages | settings`.
- [ ] Update quick launch tests for separate install and package entries.
- [ ] Add assertions for top-right settings button opening settings page.

### Task 2: Install Page

- [ ] Add failing tests for `InstallServicePage.vue`.
- [ ] Refactor `NpmInstallPanel.vue` to remove registry editing controls and only read current registry.
- [ ] Create `InstallServicePage.vue` with back and open-packages events.

### Task 3: Settings Page

- [ ] Add failing tests for `SettingsPage.vue`.
- [ ] Create settings page with registry settings and display preference controls.
- [ ] Reuse `getNpmRegistry`, `updateNpmRegistry`, `getLocalSettings`, and `updateLocalSettings`.

### Task 4: Packages Page Slimming

- [ ] Remove `NpmInstallPanel` from `InstalledPackagesPage.vue`.
- [ ] Keep package list loading, package actions, and hidden package restore behavior.
- [ ] Ensure action messages and refresh behavior still work.

### Task 5: Verification

- [ ] Run `npm test`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run build`.
- [ ] Optionally run the app and inspect the three page flows in browser.

## Self-Review

- No backend behavior changes are planned.
- No page should contain unrelated controls after the refactor.
- Existing package management actions remain in the installed packages page.
