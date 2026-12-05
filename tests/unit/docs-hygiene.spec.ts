import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const LOCAL_PATH_RE = /(?:(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|\/root\/|\\\\wsl(?:\.localhost|\$)?\\)/iu

function normalizePkgPath(entry: string): string {
  return entry.replace(/^\.\//, '').replace(/\/$/, '')
}

describe('docs hygiene', () => {
  it('keeps package.json files aligned with docs/*.md and existing paths', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { files?: string[] }
    const rawFiles = pkg.files ?? []
    const normalized = new Set(rawFiles.map(normalizePkgPath))
    const mdFiles = readdirSync(join(ROOT, 'docs')).filter((name) => name.endsWith('.md'))
    for (const md of mdFiles) {
      expect(normalized.has(`docs/${md}`) || normalized.has('docs')).toBe(true)
    }
    for (const entry of rawFiles) {
      const clean = normalizePkgPath(entry)
      if (!clean || /[*?[\]{}]/.test(clean) || clean === 'lib') continue
      expect(existsSync(join(ROOT, clean)), `package.json files entry missing: ${entry}`).toBe(true)
    }
  })

  it('has no leaked machine-local paths in markdown documentation', () => {
    const docsDir = join(ROOT, 'docs')
    const targets = [
      'README.md',
      'README.en.md',
      ...readdirSync(docsDir)
        .filter((name) => name.endsWith('.md'))
        .map((name) => `docs/${name}`),
    ]
    if (existsSync(join(ROOT, 'example/README.md'))) {
      targets.push('example/README.md')
    }
    for (const rel of targets) {
      const abs = join(ROOT, rel)
      expect(existsSync(abs), `missing doc: ${rel}`).toBe(true)
      expect(readFileSync(abs, 'utf8'), `leaked local path in ${rel}`).not.toMatch(LOCAL_PATH_RE)
    }
  })
})
