---
name: fix-workspace-trust
description: Diagnose and repair Claude Code workspace trust / permission misconfiguration — the case where `permissions.additionalDirectories` from `.claude/settings.json` are silently ignored with "Ignoring N permissions.additionalDirectories entries … this workspace has not been trusted". Detects whether the current project's `hasTrustDialogAccepted` flag in `~/.claude.json` is `false` or missing (matching the stored project key regardless of slash direction or drive-letter form), backs the file up, sets the flag with a safe anchored edit scoped to this project only, verifies the file still parses, and tells you to restart. Runs identically on Windows (PowerShell), macOS, and Linux. Use when sibling/additional directories are inaccessible or you see the trust warning.
---

# Fix workspace trust / permissions

Claude Code only honours `permissions.additionalDirectories` (the sibling-repo grants in
`.claude/settings.json`) once the **workspace is trusted**. Trust is recorded per project in
`~/.claude.json` under `projects["<project-path>"].hasTrustDialogAccepted`. If that flag is `false`,
or the project entry is half-initialized / missing, no trust dialog fires and the extra directories
are dropped with:

> Ignoring N permissions.additionalDirectories entries from .claude/settings.json: this workspace has
> not been trusted.

This skill repairs that flag safely. `~/.claude.json` is large, deeply nested, and shared by every
project on the machine, so the cardinal rule is: **never rewrite the whole file.** Read it freely
(read-only is safe); write only via a single anchored edit scoped to the current project key.

**Cross-platform:** every command below is a `node …` one-liner plus the editor's own tools, so this
skill runs **identically under PowerShell and bash** — Windows, macOS, or Linux. It relies only on
`node` (already present in every harness repo — it is the engine's runtime), not on `jq`, `grep`,
`cp`, `date`, or POSIX `$(…)` / `${…}` expansions, none of which exist under PowerShell. The commands
compute `~/.claude.json` from `os.homedir()` and resolve the project key themselves, so there is no
path to paste by hand (Windows paths carry backslashes that would corrupt a shell string).

## 0. Locate the config and diagnose (read-only)

The config file is `~/.claude.json` — resolved as `os.homedir() + "/.claude.json"` (on Windows,
`C:\Users\<you>\.claude.json`). The project key is the absolute path of the current working directory
**as it appears in that file**. Claude Code may store it with either slash direction and, on Windows,
in drive-letter form (`C:/Users/you/repo`), so match it with `path.relative(storedKey, cwd) === ""`,
which treats `/` and `\` as equivalent and is case-insensitive on Windows — no substring guessing.

Resolve the key and report the current flag state in one step:

```bash
node -e "const fs=require('fs'),os=require('os'),path=require('path');const c=path.join(os.homedir(),'.claude.json');const j=JSON.parse(fs.readFileSync(c,'utf8'));const keys=Object.keys(j.projects||{}).filter(k=>path.relative(k,process.cwd())==='');if(!keys.length){console.log('NO ENTRY for '+process.cwd());process.exit(0)}for(const k of keys){const p=j.projects[k];console.log('key: '+k);console.log('  hasTrustDialogAccepted: '+JSON.stringify(p.hasTrustDialogAccepted));console.log('  hasCompletedProjectOnboarding: '+JSON.stringify(p.hasCompletedProjectOnboarding))}"
```

Use the printed `key:` value verbatim as `<KEY>` when you edit in step 2. Read the reported flag:

- `true`  → already trusted. **No-op:** report that trust is already set and stop (still confirm the
  warning is gone after a restart).
- `false` → needs the fix (step 2).
- `null`  → the entry exists but the flag is absent; add it in step 2.
- `NO ENTRY` → the project entry doesn't exist yet. The project is half-initialized: the simplest safe
  fix is to let Claude Code create the entry (open the project once so it writes a `projects["<KEY>"]`
  block), then re-run this skill. Do **not** hand-craft a brand-new project object.

Also confirm the related signal so the user sees the whole picture — `.claude/settings.json`'s
`permissions.additionalDirectories` is what you expect (a `false`/missing `hasCompletedProjectOnboarding`,
already surfaced above, often travels with the trust one; fix it the same anchored way if it blocks trust).

## 1. Back up, then edit (anchored, scoped to this project only)

**Always back up first** (writes `~/.claude.json.bak.<epoch>` next to the config):

```bash
node -e "const fs=require('fs'),os=require('os'),path=require('path');const c=path.join(os.homedir(),'.claude.json');const b=c+'.bak.'+Date.now();fs.copyFileSync(c,b);console.log('backup: '+b)"
```

Then make a **single anchored edit** using the editor's exact-string replace — do **not** reserialize
the file. The editor's find-and-replace is inherently cross-platform and is the right tool here: read
the few lines around `<KEY>`, find the `"hasTrustDialogAccepted": false` nested directly under **this**
project's object (disambiguate with the surrounding `"<KEY>": {` text so the match is unique across the
file), and replace `false` → `true` in that one spot. If the flag is missing, insert
`"hasTrustDialogAccepted": true,` as the first field inside this project's object, again anchored on the
unique `"<KEY>": {` opening so no other project is touched. Never do a global `false` → `true`.

## 2. Verify it still parses

A corrupt `~/.claude.json` breaks every project, so validate before declaring success — re-parse it,
then re-run the step-0 diagnose to confirm the flag now reads `true`:

```bash
node -e "const fs=require('fs'),os=require('os'),path=require('path');const c=path.join(os.homedir(),'.claude.json');JSON.parse(fs.readFileSync(c,'utf8'));console.log('valid JSON')"
```

If validation fails, restore the most recent backup immediately, then retry with a tighter anchor:

```bash
node -e "const fs=require('fs'),os=require('os'),path=require('path');const c=path.join(os.homedir(),'.claude.json');const d=path.dirname(c),base=path.basename(c);const bak=fs.readdirSync(d).filter(f=>f.startsWith(base+'.bak.')).sort().pop();fs.copyFileSync(path.join(d,bak),c);console.log('restored from '+bak)"
```

## 3. Report and restart

End with a short report:

- **What changed:** the project key edited and the flag's old → new value (or "already trusted / no
  entry yet — nothing changed").
- **Backup:** the path of the `.bak.<epoch>` you wrote.
- **Validation:** JSON re-parsed OK.
- **Action required:** trust is read at startup — **fully restart Claude Code** (quit and reopen, not
  just `/clear`) for the new trust state to take effect and for `additionalDirectories` to load.

## Definition of done

`~/.claude.json` still parses; `projects["<KEY>"].hasTrustDialogAccepted` is `true` (or was already);
a timestamped backup exists; only this project's flag changed; the user has been told to restart.
