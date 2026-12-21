import { ourongxing } from "@ourongxing/eslint-config"

export default ourongxing({
  type: "app",
  // ⚠️ Seems like the ignore patterns must not start with "./"
  ignores: ["src/routeTree.gen.ts", "imports.app.d.ts", "public/", ".vscode", "**/*.json", "vr/"],
})
