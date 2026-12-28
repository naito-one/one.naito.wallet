// format what is staged, and leave unstaged changes out of the commit
// usage: the pre-commit hook runs it, from the repo root

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { format, getFileInfo, resolveConfig } from 'prettier'

function git(args, input) {
  return execFileSync('git', args, {
    input,
    encoding: 'utf8',
    maxBuffer: Infinity,
  })
}

/**
 * Lists the staged files that have content to format, leaving out deleted files and symlinks
 */
function getStagedFiles() {
  // each file is two NUL-terminated fields: ":<old mode> <mode> <old hash> <hash> <status>", then its path
  const fields = git([
    'diff',
    '--cached',
    '--raw',
    '--no-abbrev',
    '--no-renames',
    '--diff-filter=ACM',
    '-z',
  ]).split('\0')
  const files = []
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [, mode, , hash] = fields[i].split(' ')
    if (mode.startsWith('100')) {
      files.push({ mode, hash, path: fields[i + 1] })
    }
  }
  return files
}

const formattedFiles = []
for (const file of getStagedFiles()) {
  const { ignored, inferredParser } = await getFileInfo(file.path, {
    ignorePath: ['.gitignore', '.prettierignore'],
  })
  if (ignored || !inferredParser) {
    continue
  }
  const config = await resolveConfig(file.path, { editorconfig: true })
  const options = { ...config, filepath: file.path }
  const staged = git(['cat-file', 'blob', file.hash])
  try {
    const formatted = await format(staged, options)
    formattedFiles.push({ ...file, options, staged, formatted })
  } catch (error) {
    console.error(`${file.path}: ${error.message}`)
    process.exitCode = 1
  }
}

// a staged file that doesn't parse stops the commit before we change any file
if (process.exitCode) {
  process.exit()
}

for (const { path, mode, options, staged, formatted } of formattedFiles) {
  if (formatted !== staged) {
    const hash = git(['hash-object', '-w', '--stdin'], formatted).trim()
    git(['update-index', '-z', '--index-info'], `${mode} ${hash}\t${path}\0`)
  }

  // without formatting the working copy too, git would show the formatting as undone by unstaged changes
  if (!existsSync(path)) {
    continue
  }
  const working = readFileSync(path, 'utf8')
  // unstaged work may not parse yet, so we leave it as it is
  const formattedWorking =
    working === staged
      ? formatted
      : await format(working, options).catch(() => working)
  if (formattedWorking !== working) {
    writeFileSync(path, formattedWorking)
  }
}
