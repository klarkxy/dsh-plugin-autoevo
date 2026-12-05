import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const LOCAL_PATH_RE = /(?:[A-Za-z]:\\Users\\|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/)/u

describe('docs hygiene', () => {
  it('keeps package.json files aligned with docs/*.md', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { files?: string[] }
    const files = new Set(pkg.files ?? [])
    const mdFiles = readdirSync(join(ROOT, 'docs')).filter((name) => name.endsWith('.md'))
    for (const md of mdFiles) {
      expect(files.has(`docs/${md}`) || files.has('docs/') || files.has('docs')).toBe(true)
    }
  })

  it('has no leaked machine-local paths in top-level and architecture docs', () => {
    for (const rel of ['README.md', 'README.en.md', 'docs/architecture.md']) {
      const abs = join(ROOT, rel)
      expect(existsSync(abs)).toBe(true)
      expect(readFileSync(abs, 'utf8')).not.toMatch(LOCAL_PATH_RE)
    }
  })
})
