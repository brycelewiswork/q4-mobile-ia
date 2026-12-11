import type { Plugin } from "vite"

/**
 * Lets the sketch run as a Home Screen web app, with no browser bars. index.html is a base file, so the tags go in here:
 * - viewport-fit=cover, so env(safe-area-inset-*) report the real notch and home indicator (IosFrame's phone mode reads them)
 * - the iOS web-app tags; the status bar is translucent and the app draws under it, padded by --safe-top
 * - the manifest (Android and newer iOS) and the Home Screen icon
 */
export function webAppPlugin(): Plugin {
  return {
    name: "sketch-web-app",
    transformIndexHtml(html) {
      return {
        html: html.replace(/<meta name="viewport" content="[^"]*"\s*\/?>/, '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />'),
        tags: [
          { tag: "meta", attrs: { name: "apple-mobile-web-app-capable", content: "yes" }, injectTo: "head" },
          { tag: "meta", attrs: { name: "mobile-web-app-capable", content: "yes" }, injectTo: "head" },
          { tag: "meta", attrs: { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" }, injectTo: "head" },
          { tag: "meta", attrs: { name: "apple-mobile-web-app-title", content: "Homebase" }, injectTo: "head" },
          { tag: "link", attrs: { rel: "apple-touch-icon", href: "/app/icon-180.png" }, injectTo: "head" },
          { tag: "link", attrs: { rel: "manifest", href: "/manifest.webmanifest" }, injectTo: "head" },
        ],
      }
    },
  }
}
