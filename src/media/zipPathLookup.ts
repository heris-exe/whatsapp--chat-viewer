/** Same key rules as blob URL maps: full path, short key, basename index (O(1)). */

function basename(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/')
  return parts[parts.length - 1] ?? path
}

export function lookupZipEntryPath(
  name: string | undefined,
  pathByKey: Map<string, string>,
  pathByBasename: Map<string, string>,
): string | undefined {
  if (!name) return undefined
  if (pathByKey.has(name)) return pathByKey.get(name)
  const base = basename(name)
  if (pathByKey.has(base)) return pathByKey.get(base)
  return pathByBasename.get(base)
}
