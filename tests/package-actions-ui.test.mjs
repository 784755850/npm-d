import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('frontend api client exposes package start stop and uninstall calls', async () => {
  const source = await readProjectFile('src/services/localApi.ts')

  assert.match(source, /export interface PackageProcessResult/)
  assert.match(source, /startInstalledPackage\(/)
  assert.match(source, /fetchJson<PackageProcessResult>\('\/api\/npm\/packages\/start'/)
  assert.match(source, /stopInstalledPackage\(/)
  assert.match(source, /fetchJson<PackageProcessResult>\('\/api\/npm\/packages\/stop'/)
  assert.match(source, /uninstallInstalledPackage\(/)
  assert.match(source, /fetchJson<PackageProcessResult>\('\/api\/npm\/packages\/uninstall'/)
})

test('InstalledPackageList renders start stop and uninstall controls for each package', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /defineEmits<\{/)
  assert.match(source, /start: \[pkg: InstalledNpmPackage\]/)
  assert.match(source, /stop: \[pkg: InstalledNpmPackage\]/)
  assert.match(source, /uninstall: \[pkg: InstalledNpmPackage\]/)
  assert.match(source, /ignore: \[pkg: InstalledNpmPackage\]/)
  assert.match(source, /restore: \[pkg: InstalledNpmPackage\]/)
  assert.match(source, /pkg\.bin\.length > 0/)
  assert.match(source, /@click="emit\('start', pkg\)"/)
  assert.match(source, /@click="emit\('stop', pkg\)"/)
  assert.match(source, /@click="emit\('uninstall', pkg\)"/)
  assert.match(source, /@click="isIgnoredPackage\(pkg\) \? emit\('restore', pkg\) : emit\('ignore', pkg\)"/)
  assert.match(source, /启动/)
  assert.match(source, /停止/)
  assert.match(source, /卸载/)
  assert.match(source, /恢复显示/)
  assert.match(source, /不显示/)
})

test('InstalledPackageList presents packages as compact icon apps with one-click actions', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /function packageIconName\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /pkg\.name\.split\('\/'\)\.at\(-1\)/)
  assert.match(source, /\.replace\(\/\^\(npm-\)\//)
  assert.match(source, /class="package-icon-grid"/)
  assert.match(source, /class="package-icon-card"/)
  assert.match(source, /class="app-glyph"/)
  assert.match(source, /\{\{ packageIconName\(pkg\) \}\}/)
  assert.match(source, /class="package-status-badge"/)
  assert.match(source, /class="package-quick-actions"/)
  assert.match(source, /:aria-label="`启动/)
  assert.match(source, /:aria-label="`停止/)
  assert.match(source, /:aria-label="`卸载/)
  assert.match(source, /:aria-label="isIgnoredPackage\(pkg\) \? `恢复显示/)
  assert.match(source, /一键启动/)
  assert.match(source, /一键关闭/)
  assert.match(source, /一键卸载/)
  assert.match(source, /查看详情/)
})

test('InstalledPackageList keeps detailed package information behind the details control', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.doesNotMatch(source, /class="package-meta"/)
  assert.match(source, /<details class="package-details">/)
  assert.match(source, /<summary>查看详情<\/summary>/)
  assert.match(source, /class="detail-grid"/)
  assert.match(source, /<dt>版本<\/dt>/)
  assert.match(source, /<dd>v\{\{ pkg\.version \}\}<\/dd>/)
  assert.match(source, /<dt>安装目录<\/dt>/)
  assert.match(source, /<dd>\{\{ pkg\.installPath \}\}<\/dd>/)
  assert.match(source, /<dt>命令入口<\/dt>/)
  assert.match(source, /pkg\.bin\.map\(\(bin\) => bin\.name\)\.join\(', '\)/)
})

test('InstalledPackageList supports search filters and collapsible grouped sections', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /import \{ computed, shallowRef/)
  assert.match(source, /runningPackageNames\?: string\[\]/)
  assert.match(source, /import \{ buildPackageListModel, type PackageFilter \} from '\.\/packageListModel'/)
  assert.match(source, /const searchKeyword = shallowRef\(''\)/)
  assert.match(source, /const activeFilter = shallowRef<PackageFilter>\('all'\)/)
  assert.match(source, /const collapsedGroups = shallowRef<Set<string>>/)
  assert.match(source, /const packageListModel = computed/)
  assert.match(source, /buildPackageListModel\(\{/)
  assert.match(source, /const groupedPackages = computed\(\(\) => packageListModel\.value\.groups\)/)
  assert.match(source, /function toggleGroup\(groupId: string\)/)
  assert.match(source, /v-model="searchKeyword"/)
  assert.match(source, /placeholder="搜索包名"/)
  assert.match(source, /v-for="filter in filters"/)
  assert.match(source, /v-for="group in groupedPackages"/)
  assert.match(source, /@click="toggleGroup\(group.id\)"/)
  assert.match(source, /运行中/)
  assert.match(source, /可启动/)
  assert.match(source, /普通包/)
  assert.match(source, /隐藏应用/)
})

test('InstalledPackageList searches only by package name', async () => {
  const source = await readProjectFile('src/components/service/packageListModel.ts')

  assert.match(source, /const keyword = input\.searchKeyword\.trim\(\)\.toLowerCase\(\)/)
  assert.match(source, /return pkg\.name\.toLowerCase\(\)\.includes\(keyword\)/)
  assert.doesNotMatch(source, /return \[\s*pkg\.name,\s*pkg\.version,\s*pkg\.installPath,/)
})

test('InstalledPackageList treats hidden applications as a mutually exclusive category', async () => {
  const componentSource = await readProjectFile('src/components/service/InstalledPackageList.vue')
  const source = await readProjectFile('src/components/service/packageListModel.ts')

  assert.match(componentSource, /\{ id: 'hidden', label: '隐藏应用' \}/)
  assert.match(componentSource, /ignoredPackageNames\?: string\[\]/)
  assert.match(componentSource, /ignoredPackageNames: props\.ignoredPackageNames/)
  assert.match(source, /const isHidden = ignoredPackageSet\.has\(pkg\.name\)/)
  assert.match(source, /input\.activeFilter === 'hidden' && isHidden/)
  assert.match(source, /input\.activeFilter !== 'hidden' && !isHidden/)
  assert.match(source, /const hidden = paginatedPackages\.filter\(\(pkg\) => ignoredPackageSet\.has\(pkg\.name\)\)/)
  assert.match(source, /id: 'hidden'/)
  assert.match(source, /title: '隐藏应用'/)
  assert.match(componentSource, /restore: \[pkg: InstalledNpmPackage\]/)
  assert.match(componentSource, /@click="isIgnoredPackage\(pkg\) \? emit\('restore', pkg\) : emit\('ignore', pkg\)"/)
  assert.match(componentSource, /恢复显示/)
})

test('InstalledPackageList paginates filtered packages before grouping', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /const pageSize = 8/)
  assert.match(source, /const currentPage = shallowRef\(1\)/)
  assert.match(source, /const packageListModel = computed/)
  assert.match(source, /const totalPages = computed\(\(\) => packageListModel\.value\.totalPages\)/)
  assert.match(source, /pageSize,/)
  assert.match(source, /const visiblePackages = computed\(\(\) => packageListModel\.value\.visiblePackages\)/)
  assert.match(source, /watch\(\[searchKeyword, activeFilter\]/)
  assert.match(source, /currentPage\.value = 1/)
  assert.match(source, /const groupedPackages = computed\(\(\) => packageListModel\.value\.groups\)/)
  assert.match(source, /class="pagination"/)
  assert.match(source, /@click="goToPreviousPage"/)
  assert.match(source, /@click="goToNextPage"/)
  assert.match(source, /第 \{\{ currentPage \}\} \/ \{\{ totalPages \}\} 页/)
})

test('InstalledPackagesPage calls package action APIs and refreshes package list', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /startInstalledPackage/)
  assert.match(source, /stopInstalledPackage/)
  assert.match(source, /uninstallInstalledPackage/)
  assert.match(source, /async function startPackage\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /startInstalledPackage\(\{ name: pkg\.name, command: pkg\.bin\[0\]\.name \}\)/)
  assert.match(source, /async function stopPackage\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /stopInstalledPackage\(\{ name: pkg\.name \}\)/)
  assert.match(source, /async function uninstallPackage\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /window\.prompt/)
  assert.match(source, /uninstallInstalledPackage\(\{ name: pkg\.name, confirmName \}\)/)
  assert.match(source, /@start="startPackage"/)
  assert.match(source, /@stop="stopPackage"/)
  assert.match(source, /@uninstall="uninstallPackage"/)
})

test('InstalledPackagesPage passes running package names into the list component', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /const runningPackageNames = shallowRef<string\[\]>\(\[\]\)/)
  assert.match(source, /runningPackageNames\.value = Array\.from\(new Set\(\[\.\.\.runningPackageNames\.value, pkg\.name\]\)\)/)
  assert.match(source, /runningPackageNames\.value = runningPackageNames\.value\.filter\(\(name\) => name !== pkg\.name\)/)
  assert.match(source, /:running-package-names="runningPackageNames"/)
})

test('InstalledPackagesPage treats ignored packages as a list visibility state', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /getLocalSettings/)
  assert.match(source, /addIgnoredPackage/)
  assert.match(source, /removeIgnoredPackage/)
  assert.match(source, /const settings = shallowRef<LocalSettings \| null>\(null\)/)
  assert.match(source, /const ignoredPackageNames = computed\(\(\) => settings\.value\?\.ignoredPackages \?\? \[\]\)/)
  assert.doesNotMatch(source, /const hiddenPackageSet = computed/)
  assert.doesNotMatch(source, /const hiddenPackageDetails = computed/)
  assert.doesNotMatch(source, /const visiblePackages = computed/)
  assert.match(source, /async function loadSettings\(\)/)
  assert.match(source, /settings\.value = await getLocalSettings\(\)/)
  assert.match(source, /async function loadPageData\(\)/)
  assert.match(source, /Promise\.all\(\[loadPackages\(\), loadSettings\(\)\]\)/)
  assert.match(source, /async function ignorePackage\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /settings\.value = await addIgnoredPackage\(\{ name: pkg\.name \}\)/)
  assert.match(source, /async function restoreIgnoredPackage\(name: string\)/)
  assert.match(source, /settings\.value = await removeIgnoredPackage\(name\)/)
  assert.match(source, /:packages="packages"/)
  assert.match(source, /:ignored-package-names="ignoredPackageNames"/)
  assert.match(source, /@ignore="ignorePackage"/)
  assert.match(source, /@restore="restoreIgnoredPackage\(\$event\.name\)"/)
})

test('InstalledPackageList shows ignored state and allows restoring hidden packages', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /ignoredPackageNames\?: string\[\]/)
  assert.match(source, /const ignoredPackageSet = computed\(\(\) => new Set\(props\.ignoredPackageNames \?\? \[\]\)\)/)
  assert.match(source, /function isIgnoredPackage\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /ignoredPackageSet\.value\.has\(pkg\.name\)/)
  assert.match(source, /function packageStatusLabel\(pkg: InstalledNpmPackage\)/)
  assert.match(source, /return '已忽略'/)
  assert.match(source, /packageStatusLabel\(pkg\)/)
  assert.match(source, /:disabled="busyPackageName === pkg\.name"/)
  assert.match(source, /isIgnoredPackage\(pkg\) \? emit\('restore', pkg\) : emit\('ignore', pkg\)/)
  assert.match(source, /恢复显示/)
  assert.match(source, /不显示/)
})
