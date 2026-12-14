# Worker Wonderland

An Orca sidebar plugin with two ASCII views: a Christmas tree and a Hanukkah menorah.

## Screenshots

Both screenshots show sample workers in the actual Orca panel. They contain no live workspace or worker names.

| Christmas tree | Menorah |
|---|---|
| <img src="docs/images/tree.png" width="320" alt="ASCII Christmas tree with green, amber and blue worker lights, gold garlands, and sample workers in Orca"> | <img src="docs/images/menorah.png" width="320" alt="ASCII nine-branch menorah with green, amber and blue worker lights and sample workers in Orca"> |

## Install

Use a current Orca desktop release with the `orca` CLI available. No Bun, Node.js or build is necessary to install the plugin.

1. Open Orca.
2. Run this command:

   ```sh
   orca plugin install murbany-lola/orca-worker-wonderland --ref main
   ```

3. Read the access that Orca prints. The plugin requests workspace names and agent states.
4. Run the exact approval command that Orca prints. Its fingerprint applies to your installation; do not copy another person's fingerprint.
5. Open the panel with the plugin key returned by installation. For this GitHub repository, the key is `murbany-lola.worker-tree`:

   ```sh
   orca plugin open murbany-lola.worker-tree
   ```

Select **Tree** or **Menorah**. Select **Try demo** if no workers are active.

If `orca` is not on PATH on macOS, use `/Applications/Orca.app/Contents/Resources/bin/orca` in place of `orca`.
The repository must be readable by Git on the machine running Orca. A private repository requires collaborator access and Git authentication.

## Share with a coworker

Send the repository link and this message:

> A tiny holiday status panel for Orca. Every worker gets a light. Christmas tree or menorah, your call. Clone nothing, build nothing: follow the Install section. It reads worker states and cannot send worker commands.

Repository: https://github.com/murbany-lola/orca-worker-wonderland

## Update or remove

The install command tracks `main`. To download its latest commit:

```sh
orca plugin update murbany-lola.worker-tree
```

Orca requests new approval if an update asks for more access. To remove the installed plugin:

```sh
orca plugin uninstall murbany-lola.worker-tree
```

## Use the panel

Open **Worker Wonderland** in Orca's right sidebar. Select **Tree** or **Menorah**.

Each colored `o` represents an agent in the current workspace. The panel includes coordinators and workers that Orca lists as agents.

- Green lights show `working` agents.
- Amber lights show `waiting` or `blocked` agents.
- Blue lights show `done` agents. Select **Show finished** to include them.
- Unrecognized states show **Unknown**.

The panel adds and removes lights when the workspace's agent list changes. It reads a new snapshot after workspace and agent-state events. It does not poll on a timer. Finished means Orca reported `done`; it does not establish the result of a task.

Hover over a light to read the worker name and state. Click a live light to highlight its row. The panel does not send commands or switch terminals.

The tree has ASCII garlands and streamers. The menorah has nine branches and a raised center shamash. With more than nine visible agents, it stacks individual lights above the branches.

## Try the demo

Select **Try demo**. Use **Add elf** and **Remove elf** to add or remove sample workers. Click a sample light to cycle through working, waiting and finished. Finished sample workers disappear unless **Show finished** is selected.

Select **Back to live** to restore the workspace view. Demo data is labeled and does not change real workers. The view selection resets when the plugin reloads.

## Load locally

Run the commands from a machine with Orca open:

```sh
orca plugin validate /path/to/orca-worker-tree
orca plugin dev load /path/to/orca-worker-tree
```

Orca prints the exact access and approval command. Review that access before you use the approval command. Then open the panel:

```sh
orca plugin open local.worker-tree
```

This development plugin is already loaded on Max's Mac. To stop loading it:

```sh
orca plugin dev unload /path/to/orca-worker-tree
```

The installed Orca CLI on this Mac is `/Applications/Orca.app/Contents/Resources/bin/orca`. The `/usr/local/bin/orca` symlink did not resolve the app path during setup.

## Access and data

The manifest requests `workspace:read` and `agent:read`. The plugin reads workspace names, terminal labels, agent types and states. It sends no network requests, reads no terminal output, and stores no worker data.

The panel follows the focused workspace. It does not aggregate every workspace or expose controls for worker execution. Reduced-motion settings stop the light animation.

This personal prototype contains no Lola brand assets. No distribution license has been selected.

## Develop

Edit `panel/index.html`, `panel/tree.css`, and `panel/tree.js` for the interface. `panel/tree-model.js` normalizes host records. Orca reloads development plugins when source files change.

Run the focused data tests with Bun:

```sh
bun test panel/tree-model.test.js
```

Run `orca plugin check .` to validate the manifest. Its HTML-panel check does not execute the DOM. Use `orca plugin shot local.worker-tree --out /private/tmp/worker-tree.png` for an actual panel capture. Keep captures outside the plugin folder to avoid development reloads.

`preview.html` is a standalone sample-data preview. Regenerate it after interface changes with `bun make-preview.js`.
