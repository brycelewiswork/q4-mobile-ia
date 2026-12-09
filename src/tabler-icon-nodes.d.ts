// Each Tabler icon module exports its raw geometry as `__iconNode`, in the
// [tag, attrs][] format morphicons reads. The package ships no types for these
// per-icon modules, so declare the one export we use. See src/lib/icon-nodes.ts.
declare module "@tabler/icons-react/dist/esm/icons/*.mjs" {
  export const __iconNode: ReadonlyArray<readonly [string, Record<string, string | number | undefined>]>
}
