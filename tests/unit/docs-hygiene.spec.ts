import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const LOCAL_PATH_RE = /(?:(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|\/root\/|\\\\wsl(?:\.localhost|\$)?\\)/iu

function normalizePkgPath(entry: string): string {
  return entry.replace(/^\.\//, '').replace(/\/$/, '')
}

function collectMarkdownFiles(dirRel: string, out: string[]): void {
  const absDir = join(ROOT, dirRel)
  if (!existsSync(absDir)) return
  for (const name of readdirSync(absDir)) {
    if (name === 'node_modules' || name === '.git') continue
    const rel = `${dirRel}/${name}`
    const abs = join(ROOT, rel)
    const st = statSync(abs)
    if (st.isDirectory()) {
      collectMarkdownFiles(rel, out)
    } else if (name.endsWith('.md')) {
      out.push(rel)
    }
  }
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

  it('has no leaked machine-local paths in packaged markdown documentation', () => {
    const targets: string[] = []
    for (const top of ['README.md', 'README.en.md', 'CHANGELOG.md', 'SECURITY.md']) {
      if (existsSync(join(ROOT, top))) targets.push(top)
    }
    for (const dir of ['docs', 'skills', 'presets', 'example']) {
      collectMarkdownFiles(dir, targets)
    }
    expect(targets.length).toBeGreaterThan(0)
    for (const rel of targets) {
      const abs = join(ROOT, rel)
      expect(existsSync(abs), `missing doc: ${rel}`).toBe(true)
      expect(readFileSync(abs, 'utf8'), `leaked local path in ${rel}`).not.toMatch(LOCAL_PATH_RE)
    }
  })
})
