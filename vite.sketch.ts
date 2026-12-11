// Sketch-owned. This sketch's own Vite plugins, merged into the base config.
import type { PluginOption, UserConfig } from "vite"
import { notesSavePlugin } from "./vite-plugins/notes-save"
import { commentsDevPlugin } from "./vite-plugins/comments-dev"
import { webAppPlugin } from "./vite-plugins/web-app"

/** Extra Vite plugins, added after the base ones. */
export const sketchPlugins: PluginOption[] = [notesSavePlugin(), commentsDevPlugin(), webAppPlugin()]

/** Extra Vite settings, deep-merged over the base config. */
export const sketchConfig: UserConfig = {}
