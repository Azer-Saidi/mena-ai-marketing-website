#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const i18nPath = path.join(root, 'lib', 'i18n.ts')
const appPath = path.join(root, 'lib', 'i18n-app.ts')
const errorsPath = path.join(root, 'lib', 'i18n-errors.ts')
const formsPath = path.join(root, 'lib', 'i18n-forms.ts')
const reviewPath = path.join(root, 'lib', 'i18n-marketing-review.ts')

function parseLocaleBlock(content, lang) {
  const re = new RegExp(
    `${lang}:\\s*(?:Object\\.assign\\(\\{([\\s\\S]*?)\\},\\s*marketingReviewDictionaries\\.${lang}\\)|\\{([\\s\\S]*?)\\n\\s*\\},)`,
    'm',
  )
  const match = content.match(re)
  if (!match) return []
  return [...(match[1] ?? match[2]).matchAll(/'([^']+)':/g)].map((m) => m[1])
}

const marketingContent = fs.readFileSync(i18nPath, 'utf8')
const appContent = fs.readFileSync(appPath, 'utf8')
const errorsContent = fs.readFileSync(errorsPath, 'utf8')
const formsContent = fs.readFileSync(formsPath, 'utf8')
const reviewContent = fs.readFileSync(reviewPath, 'utf8')

function allLocaleContent(lang) {
  const baseKeys = [
    parseLocaleBlock(marketingContent, lang),
    parseLocaleBlock(appContent, lang),
    parseLocaleBlock(errorsContent, lang),
    parseLocaleBlock(formsContent, lang),
  ].flat()
  const reviewKeys = parseLocaleBlock(reviewContent, lang)
  return { baseKeys, reviewKeys, mergedKeys: [...new Set([...baseKeys, ...reviewKeys])] }
}

const LANGS = ['en', 'ar', 'fr']
const keysByLang = {}

for (const lang of LANGS) {
  const { baseKeys, reviewKeys, mergedKeys } = allLocaleContent(lang)
  const dupes = baseKeys.filter((k, i) => baseKeys.indexOf(k) !== i)
  const duplicateReviewKeys = reviewKeys.filter((k, i) => reviewKeys.indexOf(k) !== i)
  keysByLang[lang] = mergedKeys
  if (dupes.length) {
    console.error(`Duplicate keys in ${lang}:`, [...new Set(dupes)].join(', '))
    process.exit(1)
  }
  if (duplicateReviewKeys.length) {
    console.error(`Duplicate review keys in ${lang}:`, [...new Set(duplicateReviewKeys)].join(', '))
    process.exit(1)
  }
}

const allKeys = new Set(LANGS.flatMap((lang) => keysByLang[lang]))
let failed = false

console.log('Translation key counts:', Object.fromEntries(LANGS.map((l) => [l, keysByLang[l].length])))

for (const key of [...allKeys].sort()) {
  const missing = LANGS.filter((lang) => !keysByLang[lang].includes(key))
  if (missing.length) {
    failed = true
    console.error(`Missing key "${key}" in: ${missing.join(', ')}`)
  }
}

for (const lang of LANGS) {
  const mergedContent = `${reviewContent}\n${marketingContent}\n${appContent}\n${errorsContent}\n${formsContent}`
  for (const key of keysByLang[lang]) {
    const valueRe = new RegExp(`'${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':\\s*'([^']*)'`)
    const valueReMultiline = new RegExp(
      `'${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':\\s*\\n\\s*'([^']*)'`,
    )
    const blockRe = new RegExp(
      `'${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':\\s*\\n\\s*'([\\s\\S]*?)',`,
    )
    let value = ''
    const single = mergedContent.match(valueRe)
    const multilineStart = mergedContent.match(valueReMultiline)
    const block = mergedContent.match(blockRe)
    if (single) value = single[1]
    else if (multilineStart) value = multilineStart[1]
    else if (block) value = block[1].replace(/\s*\n\s*/g, ' ').trim()

    if (!value.trim()) {
      failed = true
      console.error(`Empty translation: ${lang}.${key}`)
    }
    if (/[\uFFFD]/.test(value) || /Ã|Â|â€|ð/.test(value)) {
      failed = true
      console.error(`Suspicious encoding in ${lang}.${key}: ${value.slice(0, 80)}`)
    }
  }
}

if (failed) {
  console.error('\nvalidate-i18n: FAILED')
  process.exit(1)
}

console.log('\nvalidate-i18n: PASS')
