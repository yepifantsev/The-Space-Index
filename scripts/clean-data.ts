import { readdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import defaultSources from './fetchers/index.ts'
import type { FetcherSource } from './lib/fetcher.types.ts'

export interface CleanGeneratedDataOptions {
  dataDir?: string
  sources?: ReadonlyArray<Pick<FetcherSource, 'name'>>
}

// Cleans up stale data files in the generated data directory. 
// Removes JSON files that do not correspond to the current set of fetcher sources.
export async function cleanGeneratedData({
  dataDir = fileURLToPath(new URL('../data/', import.meta.url)),
  sources = defaultSources,
}: CleanGeneratedDataOptions = {}): Promise<string[]> {
  const names = new Set(sources.map((source) => source.name))
  const removed: string[] = []

  for (const relativeDir of ['', 'raw']) {
    const dir = path.join(dataDir, relativeDir)
    let files: string[]
    try {
      files = await readdir(dir)
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) continue
      throw error
    }

    for (const file of files) {
      if (!file.endsWith('.json')) continue
      const name = file.slice(0, -'.json'.length)
      if (names.has(name)) continue
      await unlink(path.join(dir, file))
      removed.push(path.join(relativeDir, file))
    }
  }

  return removed
}

/* If this script is run directly, clean up stale data files and log the removed files. */

const isMain = Boolean(
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url),
)

if (isMain) {
  const removed = await cleanGeneratedData()
  for (const file of removed) console.log(`Removed stale data: ${file}`)
}
