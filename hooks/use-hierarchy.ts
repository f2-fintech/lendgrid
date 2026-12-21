import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import {
  hierarchyApi,
  HierarchyFilterType,
  HierarchyNodeType,
} from '@/lib/hierarchy-api'

export function useHierarchyRoots(
  filter: HierarchyFilterType,
  page = 1,
  limit = 20,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.hierarchy.roots(filter, page, limit),
    queryFn: () => hierarchyApi.getRoots(filter, page, limit, false),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useHierarchyChildren(
  parentId: string,
  parentType: HierarchyNodeType,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.hierarchy.children(parentType, parentId),
    queryFn: () => hierarchyApi.getChildren(parentId, parentType, false),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled,
  })
}

export function useHierarchySearch(
  filter: HierarchyFilterType,
  query: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.hierarchy.search(filter, query),
    queryFn: () => hierarchyApi.searchNodes(filter, query, 25, false),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: enabled && query.trim().length > 0,
  })
}

export function useRefreshHierarchy() {
  const queryClient = useQueryClient()

  return async (filter: HierarchyFilterType, page: number, limit: number) => {
    // 1. Bypass 30s server cache with refresh: true and update active roots
    const freshRoots = await hierarchyApi.getRoots(filter, page, limit, true)
    queryClient.setQueryData(
      queryKeys.hierarchy.roots(filter, page, limit),
      freshRoots,
    )
    // 2. Invalidate all hierarchy queries (roots, expanded children, and search)
    await queryClient.invalidateQueries({ queryKey: queryKeys.hierarchy.all })
  }
}
