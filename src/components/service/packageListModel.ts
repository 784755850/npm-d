import type { InstalledNpmPackage } from '@/services/localApi'

export type PackageFilter = 'all' | 'runnable' | 'plain' | 'running' | 'hidden'

export interface PackageGroup {
  id: string
  title: string
  description: string
  packages: InstalledNpmPackage[]
}

export interface PackageListModel {
  visiblePackages: InstalledNpmPackage[]
  paginatedPackages: InstalledNpmPackage[]
  groups: PackageGroup[]
  totalPages: number
}

export interface PackageListModelInput {
  packages: InstalledNpmPackage[]
  activeFilter: PackageFilter
  searchKeyword: string
  runningPackageNames?: string[]
  ignoredPackageNames?: string[]
  currentPage: number
  pageSize: number
}

export function buildPackageListModel(input: PackageListModelInput): PackageListModel {
  const keyword = input.searchKeyword.trim().toLowerCase()
  const runningPackageSet = new Set(input.runningPackageNames ?? [])
  const ignoredPackageSet = new Set(input.ignoredPackageNames ?? [])

  const visiblePackages = input.packages.filter((pkg) => {
    const isRunning = runningPackageSet.has(pkg.name)
    const isRunnable = pkg.bin.length > 0
    const isHidden = ignoredPackageSet.has(pkg.name)
    const matchesVisibleCategory = input.activeFilter !== 'hidden' && !isHidden
    const matchesFilter =
      (input.activeFilter === 'all' && matchesVisibleCategory) ||
      (input.activeFilter === 'running' && isRunning && matchesVisibleCategory) ||
      (input.activeFilter === 'runnable' && isRunnable && !isRunning && matchesVisibleCategory) ||
      (input.activeFilter === 'plain' && !isRunnable && matchesVisibleCategory) ||
      (input.activeFilter === 'hidden' && isHidden)

    if (!matchesFilter) {
      return false
    }

    if (!keyword) {
      return true
    }

    return pkg.name.toLowerCase().includes(keyword)
  })

  const totalPages = Math.max(1, Math.ceil(visiblePackages.length / input.pageSize))
  const startIndex = (input.currentPage - 1) * input.pageSize
  const paginatedPackages = visiblePackages.slice(startIndex, startIndex + input.pageSize)

  const hidden = paginatedPackages.filter((pkg) => ignoredPackageSet.has(pkg.name))
  const running = paginatedPackages.filter((pkg) => runningPackageSet.has(pkg.name) && !ignoredPackageSet.has(pkg.name))
  const runnable = paginatedPackages.filter((pkg) => pkg.bin.length > 0 && !runningPackageSet.has(pkg.name) && !ignoredPackageSet.has(pkg.name))
  const plain = paginatedPackages.filter((pkg) => pkg.bin.length === 0 && !ignoredPackageSet.has(pkg.name))

  const groups = [
    {
      id: 'hidden',
      title: '隐藏应用',
      description: '已标记为不显示，可随时恢复',
      packages: hidden,
    },
    {
      id: 'running',
      title: '运行中',
      description: '由本软件启动，可直接停止',
      packages: running,
    },
    {
      id: 'runnable',
      title: '可启动',
      description: '检测到 bin 命令，可作为服务启动',
      packages: runnable,
    },
    {
      id: 'plain',
      title: '普通包',
      description: '未暴露可执行入口，通常只支持卸载',
      packages: plain,
    },
  ].filter((group) => group.packages.length > 0)

  return {
    visiblePackages,
    paginatedPackages,
    groups,
    totalPages,
  }
}
