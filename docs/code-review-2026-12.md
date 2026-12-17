# Code review — December 2026

A pass over `src/` and `src-tauri/src/`, looking for bugs, dead code,
duplicated logic, slow paths, unsafe Rust and misleading comments.
Dead-code detection was mechanical: an import graph from `src/main.tsx`,
string literals versus the dictionaries, CSS class names versus the
components, IPC channels versus the Rust commands. The rest was read by
hand, focusing on the riskier areas: network, paths, HTML rendering and
listeners.

## Fixed (local commits, not pushed)

| Commit | What |
| --- | --- |
| `21819e6` | Removed `JikanFetcher.tsx`, the old `VgmdbFetcher.tsx`, their IPC channels and the Rust `jikan_search` / `vgmdb_search` / `vgmdb_album` commands. |
| `758642d` | Removed the orphaned `components/editor-shell/*` and `styles/editor-shell.css`. Their only user went away with the plugin library on Nov 29. This also drops the `.es-*` rules in `mobile.css`. |
| `4ca4ffd` | Dropped 104 dictionary keys from es/pt/fr that no code uses (old Settings sections, the Jikan/VGMdb windows, a removed gacha birthdays widget…). Gacha skill kinds that come from downloaded data (`Resonance Skill`, `Skill 2`, `Assist`…) and strings sent by Rust were kept. |
| `fb6b04f` | Removed functions and icons that nothing calls: `isCellOff`, `hasBangboo`, `wikiOf`, `_clearHomeRegistryForTests`, `MangaStatusIcon`, `AnimeStatusIcon`, `SaveIcon`, `ImageSaveResult`, `playlistIsEmpty`, `ruleSummary`, `HARDCOVER_TOKEN_URL`. |
| `adcb90d` | Removed CSS rules for 62 classes that no component renders (old home KPI/library cards, Maintenance section, settings grid, old topnav brand, delete-mode button…). |
| `6afbe1c` | Comments: removed "Sprint X" tags across the codebase, plus two notes about code that no longer exists. |
| `040f44c` | **Bug:** `image:download` and `image:fetch-url` built their own HTTP client, so cover downloads and images dropped from a browser ignored the proxy setting. They now use the shared client. |
| `9139c88` | Removed IPC commands that no screen calls: `library:export-text`, `system:reveal`, `storage:clear-asset-ref(s)`, plus their helpers and the `ClearAssetRefsResult` type. |
| `4d68990` | Removed the blanket `#![allow(dead_code)]` from `net.rs`, `paths.rs` and `util.rs`, which were left over from the port. The one dead helper they hid (`redact_url_for_log_public`) is gone, and the module headers now describe the modules as they are. |
| `3b50b69` | **Bug/hardening:** the gacha model player's error message was parsed with `innerHTML` on a detached `div`. That still loads `<img>` and runs `onerror` handlers, and the message carries wiki asset URLs. It is now parsed with `DOMParser`, which keeps it inert. |
| `b65dced` | One shared `usePopover` hook (`src/hooks/usePopover.ts`) replaces four copies of the same "close on outside click or Escape" effect. |
| (last commit) | Removed the needless `export type { WidgetSize }` from `home/widgets.tsx`, along with its misleading comment. |

All checks pass after each commit: `tsc --noEmit`, `vitest run` (124
files), `eslint src` (0 errors, the same 7 warnings as before),
`cargo check`, `cargo test`.

## Not changed — for Tony to decide

### Dead or half-dead features

1. **Plugin system with no plugins.** `src/plugins/registry.ts:59` has
   `PLUGINS: PluginDef[] = []`. Several parts still run for it:
   - the plumbing in `App.tsx` (preload effect at :287, unlock shortcut
     at :303–321, the `visiblePlugins` memo at :342, the plugin page at
     :2457);
   - the `unlockedPlugins` / `hiddenPlugins` / `pluginCardFields`
     settings;
   - `plugins/counts.ts`;
   - the plugin sections in `Sidebar`, `CardFieldsSettings`,
     `LibrariesSettings` and `MobileLibrariesView`;
   - all of `src-tauri/src/handlers/plugins.rs` (543 lines, 14 `plugin:*`
     commands that nothing calls, including one with its own HTTP client
     that ignores the proxy at :139).

   `PluginPageMeta` is still used by Arcade, Gacha, Home, Playlists and the
   Release calendar, so it would have to move (e.g. to `types/`) first.
   Remove everything if no plugin is coming back.
2. **`cache:clear-searches`** (`handlers/system.rs:92`). Its comment says
   "Fires from Settings → Maintenance → Clear cached searches", but no
   screen calls it any more (the Maintenance strings were unused too).
   Either bring the button back or delete the command.
3. **`vndb:detail`** (`handlers/fetchers.rs:1450`, plus its contract and
   map entries) is never invoked. I left it alone because `fetchers.rs`
   was being edited in parallel.
4. **Legacy data migrators** (`handlers/data.rs`, "0.1.7 → 0.1.7.1"
   renames) still run on every boot. They are cheap no-ops now; they can
   go once nobody upgrades from 0.1.x.

### Robustness / security

5. **No CSP** (`src-tauri/tauri.conf.json`, `"csp": null`). The renderer
   can reach commands that write to any path (`library:save-text-to`,
   `fs:mkdir`, `export:*`, `storage:copy-data-to`). Any HTML injection
   would turn into file writes. Notes and reviews are escaped
   (`renderMiniMarkdown`) and BGG descriptions go through a `textarea`,
   so I found no live injection. A CSP is still the safety net: at least
   `script-src 'self'`, with no inline handlers.
6. **PSN login ignores the proxy** (`handlers/console_achievements.rs:42`).
   It needs a client that doesn't follow redirects, so it can't reuse the
   shared one as-is. It could build its client with the same proxy
   setting. `sync.rs` `lan_client()` uses `no_proxy()` on purpose, which
   is correct.
7. **`image:download` has no size or type check.** `image:fetch-url`
   caps at 25 MB and only accepts `image/*`. `image:download` writes
   whatever the URL returns, of any size. Adding the same cap and type
   check would be cheap.
8. `handlers/gog_galaxy.rs:100,132` `unwrap()` on `as_array_mut()`. Safe
   today, because the code builds those values as arrays two lines
   earlier, but an `if let` would survive a refactor.
9. `handlers/data.rs:76–77` repeats the `BAD_CHARS` / `TRAILING` regexes
   from `util.rs:36–38`. They could share them.

### Performance

10. **`ItemCard` isn't memoized** (`src/ItemCard.tsx:46`), and
    `views/LibraryView.tsx:155–157` builds a new
    `libraryCustomFieldsShown` object for every card on every render.
    Every state change in `App` re-renders the whole visible grid. To
    fix: build `libraryCustomFieldsShown` once per category with
    `useMemo`, then wrap `ItemCard` in `React.memo`. The handlers passed
    in (`openEditPanel`, `handleDelete`, …) would need to be stable
    (`useCallback`) for the memo to help.
11. **`App.tsx` is 3,057 lines**, and the giant `useMemo` at :764 lists
    about 190 setters (eslint `exhaustive-deps` warning). The setters are
    stable, so it's not a bug, but the editor form state would read
    better as one `useReducer` or a context.

### Lint warnings still open (`npx eslint src`)

12. `App.tsx:328`, `:664` — `setSettings` / `setToast` missing from deps.
    Probably stable setters from custom hooks. Confirm, then add them or
    explain with a comment.
13. `hooks/useHistory.ts:40` — `skipHistoryRef` is missing from deps.
    Refs are stable, so it's harmless; adding it silences the warning.
14. `GenericImporter.tsx:232`, `FolderPickerHost.tsx:56`,
    `ReleaseNotes.tsx:22` export non-components next to components, which
    breaks fast refresh for those files. To fix, move the helpers to their
    own modules.

### Comments that describe a history the code no longer has

15. **Around 70 comments still talk about Electron** (`electron/...ts`,
    "same as the Electron version", "Original: `electron/handlers/system.ts`
    line 37"). The `electron/` folder doesn't exist any more. The densest
    spots are `src/utils/ipc-shim.ts` (whose own header says it works
    "across both hosts"), `src/main.tsx:10`, `src-tauri/src/lib.rs`,
    `handlers/system.rs`, `handlers/storage.rs`, `handlers/images.rs`,
    `handlers/data.rs` and `asset_protocol.rs`. About 15 more mention
    "Fase B step N", mostly in `data.rs`, `storage.rs`, `lib.rs`,
    `editor/buildItemFromForm.ts` and `editor/formActions.ts`. I only
    rewrote the three headers where the comment went with a code change
    (`net.rs`, `paths.rs`, `util.rs`). The rest is a mechanical but long
    rewrite, best done in one sitting.
16. `src/fetchers/registrations.tsx:40,85–87` still says "the
    JikanFetcher component is still on disk", and the header of
    `src-tauri/src/handlers/fetchers.rs:1–5` lists Jikan and VGMdb among
    "17 sources, 28 commands". Both files were being edited by the
    fetcher sessions, so I left these lines for them.
17. `src/styles/utilities.css:1775` still has a "Sprint I" tag. The file
    was being edited in parallel.

### Duplication worth sharing later

18. Besides the four menus now on `usePopover`, about 20 more components
    handle Escape by hand (`grep -l "e.key === 'Escape'" src`). Most are
    modals and already go through `useA11y`'s `OVERLAYS`. Check them one
    by one before folding them in.
19. 116 exports are imported nowhere outside their own file (mostly types
    and helpers used locally). Dropping the `export` would let
    `noUnusedLocals` catch them when they die. The list can be
    regenerated with an import-graph script (`docs/` doesn't keep it).
