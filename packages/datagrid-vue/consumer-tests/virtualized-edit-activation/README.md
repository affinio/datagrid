# Packed consumer regression: virtualized edit activation

Run from the workspace root with `pnpm run test:datagrid-vue:virtualized-edit-activation`. The runner packs the current Vue, Core, Worker and Formula Engine packages, installs those archives in a temporary external Vue consumer, type-checks and production-builds it, then runs the Chromium interaction test ten times. It requires Chromium to be installed for Playwright.

The fixture uses only public package entrypoints and preserves the SES interaction order: select row 0, edit row 0 / `field_0` to 123, scroll to row 99 and back, double-click row 0 / `field_0`, type 789 and commit. It asserts the editor target, emitted mutation, authoritative row 0 value 789, unchanged row 1 value 1, one component mount, zero unmounts, stable controller and root, and no browser errors.

The original published packages Vue 0.17.8 / Core 0.14.2 failed this sequence in 3/3 runs. The cause was the Vue stage's scroll-suppression guard returning before edit-session creation even though pointer and cell identities were correct. The fix permits an intentional desktop double-click during suppression while continuing to suppress touch-generated compatibility double-clicks. The corrected packed candidate passed 10/10 runs. The fixture is a regression of edit activation; the original evidence did not show an adjacent-row mutation.
