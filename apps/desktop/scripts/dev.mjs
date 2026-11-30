#!/usr/bin/env node
import { spawn } from "node:child_process";

// fcitx5 on a Wayland desktop only receives caret updates from an X11 client: Chromium's native
// Wayland text-input path never reports the cursor rectangle to the input method. Pin the desktop
// window to X11 (through XWayland) so the candidate window follows the caret. XMODIFIERS selects
// the XIM server the window talks to once it is an X11 client.
const env = { ...process.env };
if (process.platform === "linux") {
  // Overwrite instead of defaulting: a launcher may already export XDG_SESSION_TYPE=wayland,
  // and Electron follows that over the ozone hint. The background owner inherits the environment
  // but not these command-line switches, so the session type has to travel this way.
  env.ELECTRON_OZONE_PLATFORM_HINT = "x11";
  env.XDG_SESSION_TYPE = "x11";
  env.XMODIFIERS = "@im=fcitx";
  env.DISPLAY ??= ":0";
}

// `pnpm dev -- --enable-sandbox` reaches us with the separator already consumed, so re-add the
// `--` that tells electron-vite the rest belongs to Electron.
const extra = process.argv.slice(2).filter((arg) => arg !== "--");
const args = extra.length > 0 ? ["dev", "--", ...extra] : ["dev"];

const child = spawn("electron-vite", args, {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});
child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : (code ?? 0));
});
