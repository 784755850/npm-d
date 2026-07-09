import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

async function importPackageListModel() {
  const source = await readFile('src/components/service/packageListModel.ts', 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  })
  const tempDir = await mkdtemp(join(tmpdir(), 'package-list-model-'))
  const outputPath = join(tempDir, 'packageListModel.mjs')
  await writeFile(outputPath, compiled.outputText, 'utf8')

  try {
    return await import(`${pathToFileURL(outputPath).href}?${Date.now()}`)
  } finally {
    await rm(tempDir, { force: true, recursive: true })
  }
}

function packageFixture(name, binNames = []) {
  return {
    name,
    version: '1.0.0',
    scope: 'global',
    installPath: `C:/npm/${name}`,
    status: 'installed',
    bin: binNames.map((binName) => ({
      name: binName,
      path: `C:/npm/${name}/${binName}.cmd`,
    })),
  }
}

function groupNames(groups) {
  return Object.fromEntries(groups.map((group) => [
    group.id,
    group.packages.map((pkg) => pkg.name),
  ]))
}

test('hidden applications are excluded from every visible package category', async () => {
  const { buildPackageListModel } = await importPackageListModel()
  const packages = [
    packageFixture('running-tool', ['running-tool']),
    packageFixture('hidden-running-tool', ['hidden-running-tool']),
    packageFixture('runnable-tool', ['runnable-tool']),
    packageFixture('plain-library'),
  ]

  const model = buildPackageListModel({
    packages,
    activeFilter: 'all',
    runningPackageNames: ['running-tool', 'hidden-running-tool'],
    ignoredPackageNames: ['hidden-running-tool'],
    searchKeyword: '',
    currentPage: 1,
    pageSize: 8,
  })

  assert.deepEqual(model.visiblePackages.map((pkg) => pkg.name), [
    'running-tool',
    'runnable-tool',
    'plain-library',
  ])
  assert.deepEqual(groupNames(model.groups), {
    running: ['running-tool'],
    runnable: ['runnable-tool'],
    plain: ['plain-library'],
  })
})

test('hidden filter shows only ignored applications and keeps it mutually exclusive', async () => {
  const { buildPackageListModel } = await importPackageListModel()
  const packages = [
    packageFixture('running-tool', ['running-tool']),
    packageFixture('hidden-running-tool', ['hidden-running-tool']),
    packageFixture('hidden-library'),
    packageFixture('plain-library'),
  ]

  const model = buildPackageListModel({
    packages,
    activeFilter: 'hidden',
    runningPackageNames: ['running-tool', 'hidden-running-tool'],
    ignoredPackageNames: ['hidden-running-tool', 'hidden-library'],
    searchKeyword: '',
    currentPage: 1,
    pageSize: 8,
  })

  assert.deepEqual(model.visiblePackages.map((pkg) => pkg.name), [
    'hidden-running-tool',
    'hidden-library',
  ])
  assert.deepEqual(groupNames(model.groups), {
    hidden: ['hidden-running-tool', 'hidden-library'],
  })
})
