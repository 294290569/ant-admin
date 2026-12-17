import type { MenuItem } from '@/types'

/**
 * 角色权限树的数据结构与级联逻辑。
 *
 * 菜单树中既包含目录、页面，也包含按钮；隐藏的详情页（如「用户详情」）与
 * 对应的查看按钮共享同一个权限标识。为了在「只勾选按钮」时也能正确访问详情页，
 * 这里采用如下模型：
 *
 * 1. `explicitIds` 只记录用户显式勾选的节点（初始化时从已保存的 menuIds 中
 *    去掉“仅作为祖先被带入”的节点）；
 * 2. 隐藏页面若与某个显式选中的节点拥有相同权限标识，会自动作为联动节点加入
 *    `effectiveIds`（在树中显示为已选且不可单独取消）；
 * 3. 保存时提交 `effectiveIds` 及其全部祖先，保证菜单、页面与按钮权限完整；
 * 4. 取消勾选会级联移除后代，并清理不再需要的空祖先 / 联动隐藏页；
 * 5. 树的勾选/半选状态由 `effectiveIds` 反推，保证再次打开抽屉时状态不回退。
 */

export interface PermissionIndex {
  tree: MenuItem[]
  flat: MenuItem[]
  byId: Map<number, MenuItem>
  parentOf: Map<number, number>
  childrenOf: Map<number, number[]>
  /** 仅后代（不包含自身），按先序排列 */
  descendantsOf: Map<number, number[]>
  /** 仅祖先（从根到父节点），不包含自身 */
  ancestorIdsOf: Map<number, number[]>
  /** 存在子节点的节点 id（用于展开 / 收起全部） */
  folderIds: number[]
  allIds: number[]
  buttonIds: number[]
}

export interface PermissionCheckState {
  checked: number[]
  halfChecked: number[]
}

export interface PermissionSelection extends PermissionCheckState {
  /** 用户显式勾选的节点 */
  explicitIds: Set<number>
  /** 与显式节点共享权限标识的隐藏详情页 */
  companionIds: Set<number>
  /** 显式节点 + 联动隐藏页（用于计算勾选/半选状态） */
  effectiveIds: Set<number>
  /** 最终提交给后端的菜单 id（effectiveIds + 全部祖先） */
  savedIds: number[]
  buttonCount: number
}

export function createPermissionIndex(tree: MenuItem[]): PermissionIndex {
  const flat: MenuItem[] = []
  const byId = new Map<number, MenuItem>()
  const parentOf = new Map<number, number>()
  const childrenOf = new Map<number, number[]>()
  const ancestorIdsOf = new Map<number, number[]>()

  const walk = (nodes: MenuItem[], ancestors: number[]): void => {
    nodes.forEach((node) => {
      flat.push(node)
      byId.set(node.id, node)
      ancestorIdsOf.set(node.id, [...ancestors])
      const children = node.children || []
      childrenOf.set(
        node.id,
        children.map((child) => child.id),
      )
      if (children.length) walk(children, [...ancestors, node.id])
    })
  }
  walk(tree, [])

  const descendantsOf = new Map<number, number[]>()
  const collectDescendants = (id: number): number[] => {
    const result: number[] = []
    const direct = childrenOf.get(id) || []
    direct.forEach((childId) => {
      result.push(childId)
      result.push(...collectDescendants(childId))
    })
    descendantsOf.set(id, result)
    return result
  }
  flat.forEach((node) => collectDescendants(node.id))

  return {
    tree,
    flat,
    byId,
    parentOf,
    childrenOf,
    descendantsOf,
    ancestorIdsOf,
    folderIds: flat.filter((node) => (node.children?.length ?? 0) > 0).map((node) => node.id),
    allIds: flat.map((node) => node.id),
    buttonIds: flat.filter((node) => node.type === 'button').map((node) => node.id),
  }
}

/**
 * 从已保存的 menuIds 还原“显式勾选”的节点：
 * 若某个节点被保存是因为其子节点被选中（它只是祖先），则不放入显式集合。
 * 这样再次取消最后一个子节点时，空的父级才会被正确清理。
 */
export function deriveExplicitSelection(
  index: PermissionIndex,
  savedMenuIds: number[],
): Set<number> {
  const saved = new Set<number>(
    (savedMenuIds || []).map((id) => Number(id)).filter((id) => Number.isFinite(id)),
  )
  const hasSavedInSubtree = new Map<number, boolean>()
  const explicit = new Set<number>()

  for (let i = index.flat.length - 1; i >= 0; i -= 1) {
    const node = index.flat[i]
    const childHasSaved = (index.childrenOf.get(node.id) || []).some((childId) =>
      hasSavedInSubtree.get(childId),
    )
    const selfSaved = saved.has(node.id)
    hasSavedInSubtree.set(node.id, selfSaved || childHasSaved)
    if (selfSaved && !childHasSaved) explicit.add(node.id)
  }
  return explicit
}

/**
 * 与显式节点共享权限标识的隐藏详情页。
 * 例如勾选「查看用户」按钮（system:user:view）时，自动关联隐藏页面「用户详情」。
 */
export function getCompanionIds(index: PermissionIndex, explicit: Set<number>): Set<number> {
  const explicitIdsByPermission = new Map<string, number[]>()
  explicit.forEach((id) => {
    const node = index.byId.get(id)
    if (!node || node.status !== 1 || !node.permission) return
    const list = explicitIdsByPermission.get(node.permission) || []
    list.push(id)
    explicitIdsByPermission.set(node.permission, list)
  })

  const companions = new Set<number>()
  index.flat.forEach((node) => {
    if (node.type !== 'menu' || !node.hidden || node.status !== 1 || !node.permission) return
    const matches = explicitIdsByPermission.get(node.permission) || []
    if (matches.some((id) => id !== node.id)) companions.add(node.id)
  })
  return companions
}

export function collectSavedIds(index: PermissionIndex, selected: Set<number>): number[] {
  const saved = new Set<number>()
  selected.forEach((id) => {
    if (!index.byId.has(id)) return
    saved.add(id)
    ;(index.ancestorIdsOf.get(id) || []).forEach((ancestorId) => saved.add(ancestorId))
  })
  return Array.from(saved).sort((a, b) => a - b)
}

/**
 * 由“有效选中集合”（显式节点 + 联动隐藏页）反推树的勾选 / 半选状态：
 * - 所有后代均选中 => 自身选中；
 * - 自身显式选中且无后代选中 => 自身选中；
 * - 其余存在后代被选中的情况 => 半选。
 */
export function computeCheckState(
  index: PermissionIndex,
  selected: Set<number>,
): PermissionCheckState {
  const checked: number[] = []
  const halfChecked: number[] = []

  const walk = (node: MenuItem): { allSelected: boolean; anySelected: boolean } => {
    const self = selected.has(node.id)
    const children = node.children || []
    if (!children.length) {
      if (self) checked.push(node.id)
      return { allSelected: self, anySelected: self }
    }
    const childStates = children.map(walk)
    const allChildrenSelected = childStates.every((state) => state.allSelected)
    const anyChildSelected = childStates.some((state) => state.anySelected)

    let isChecked = false
    if (allChildrenSelected) {
      isChecked = true
    } else if (self && !anyChildSelected) {
      isChecked = true
    }

    if (isChecked) checked.push(node.id)
    else if (self || anyChildSelected) halfChecked.push(node.id)

    return { allSelected: isChecked, anySelected: self || anyChildSelected }
  }

  index.tree.forEach(walk)
  checked.sort((a, b) => a - b)
  halfChecked.sort((a, b) => a - b)
  return { checked, halfChecked }
}

/**
 * 切换一个节点的勾选状态，返回新的显式集合：
 * - 勾选：加入自身与全部后代；
 * - 取消：移除自身与全部后代，同时清理仅因共享权限被带入的隐藏详情页。
 * 祖先无需显式加入，保存时由 collectSavedIds 统一补齐。
 */
export function togglePermissionNode(
  index: PermissionIndex,
  explicit: Set<number>,
  nodeId: number,
  checked: boolean,
): Set<number> {
  const next = new Set(explicit)
  const node = index.byId.get(nodeId)
  if (!node) return next
  const subtreeIds = [nodeId, ...(index.descendantsOf.get(nodeId) || [])]

  if (checked) {
    subtreeIds.forEach((id) => next.add(id))
    return next
  }

  const removedPermissions = new Set<string>()
  subtreeIds.forEach((id) => {
    next.delete(id)
    const target = index.byId.get(id)
    if (target?.permission) removedPermissions.add(target.permission)
  })

  if (removedPermissions.size) {
    index.flat.forEach((item) => {
      if (item.type !== 'menu' || !item.hidden || !item.permission) return
      if (!removedPermissions.has(item.permission)) return
      if (!next.has(item.id)) return
      const hasOtherExplicit = index.flat.some(
        (other) =>
          other.id !== item.id &&
          next.has(other.id) &&
          other.status === 1 &&
          other.permission === item.permission,
      )
      if (!hasOtherExplicit) next.delete(item.id)
    })
  }
  return next
}

/** 汇总一次勾选状态：用于树展示、计数与提交 */
export function resolvePermissionSelection(
  index: PermissionIndex,
  explicitIds: Set<number>,
): PermissionSelection {
  const explicit = new Set<number>()
  explicitIds.forEach((id) => {
    if (index.byId.has(id)) explicit.add(id)
  })
  const companionIds = getCompanionIds(index, explicit)
  const effectiveIds = new Set<number>([...explicit, ...companionIds])
  const savedIds = collectSavedIds(index, effectiveIds)
  const state = computeCheckState(index, effectiveIds)
  const buttonCount = savedIds.filter((id) => index.byId.get(id)?.type === 'button').length
  return {
    explicitIds: explicit,
    companionIds,
    effectiveIds,
    savedIds,
    checked: state.checked,
    halfChecked: state.halfChecked,
    buttonCount,
  }
}
