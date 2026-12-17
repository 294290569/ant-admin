export interface TreeLike {
  children?: this[]
}

/** 深度优先展平树 */
export function flattenTree<T extends { children?: T[] }>(nodes: T[]): T[] {
  const result: T[] = []
  const walk = (list: T[]) => {
    list.forEach((node) => {
      result.push(node)
      if (node.children?.length) walk(node.children)
    })
  }
  walk(nodes)
  return result
}

/** 对树做映射，保留 children 层级 */
export function mapTree<T extends { children?: T[] }, R>(
  nodes: T[],
  mapper: (node: T, children: R[]) => R,
): R[] {
  return nodes.map((node) => {
    const children = node.children?.length ? mapTree(node.children, mapper) : []
    return mapper(node, children)
  })
}

/**
 * 过滤树：保留命中节点及其祖先路径。
 * 若某节点自身命中，则保留其完整子树；否则仅保留命中的后代分支。
 */
export function filterTree<T extends { children?: T[] }>(
  nodes: T[],
  predicate: (node: T) => boolean,
): T[] {
  const result: T[] = []
  nodes.forEach((node) => {
    if (predicate(node)) {
      result.push(node)
      return
    }
    const children = node.children?.length ? filterTree(node.children, predicate) : []
    if (children.length) {
      result.push({ ...node, children })
    }
  })
  return result
}

/** 收集树中所有节点的 key */
export function collectTreeKeys<T extends { children?: T[] }>(
  nodes: T[],
  getKey: (node: T) => string | number,
): Array<string | number> {
  return flattenTree(nodes).map(getKey)
}

/** 查找节点及其祖先 id 列表 */
export function findAncestorIds<T extends { id: number; parentId?: number; children?: T[] }>(
  nodes: T[],
  targetId: number,
  trail: number[] = [],
): number[] {
  for (const node of nodes) {
    const nextTrail = [...trail, node.id]
    if (node.id === targetId) return trail
    if (node.children?.length) {
      const found = findAncestorIds(node.children, targetId, nextTrail)
      if (found.length || node.children.some((child) => child.id === targetId)) return found
    }
  }
  return []
}

/** 在树中查找匹配节点 */
export function findTreeNode<T extends { children?: T[] }>(
  nodes: T[],
  predicate: (node: T) => boolean,
): T | undefined {
  for (const node of nodes) {
    if (predicate(node)) return node
    if (node.children?.length) {
      const found = findTreeNode(node.children, predicate)
      if (found) return found
    }
  }
  return undefined
}

/** 构建树（列表需已包含 id / parentId） */
export function buildTree<T extends { id: number; parentId: number; sort?: number }>(
  list: T[],
): Array<T & { children?: T[] }> {
  type MutableNode = T & { children?: MutableNode[] }
  const map = new Map<number, MutableNode>()
  list.forEach((item) => map.set(item.id, { ...item, children: [] }))
  const roots: MutableNode[] = []
  map.forEach((item) => {
    const parent = map.get(item.parentId)
    if (item.parentId !== 0 && parent) {
      parent.children!.push(item)
    } else {
      roots.push(item)
    }
  })
  const clean = (nodes: MutableNode[]): Array<T & { children?: T[] }> => {
    const sorted = [...nodes]
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.id - b.id)
    return sorted.map((node) => {
      const children = node.children?.length ? clean(node.children) : undefined
      const { children: _removed, ...rest } = node
      return (children ? { ...rest, children } : rest) as T & { children?: T[] }
    })
  }
  return clean(roots)
}
