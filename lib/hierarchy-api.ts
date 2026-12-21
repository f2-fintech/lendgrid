import { gqlFetch } from './http-client'

export type HierarchyFilterType = 'OMS_STAFF' | 'CHANNEL_PARTNER' | 'DIRECT'
export type HierarchyNodeType = 'OMS_STAFF' | 'CHANNEL_PARTNER'

export interface HierarchyNode {
  id: string
  nodeType: HierarchyNodeType
  name: string
  code?: string
  employeeCode?: string
  companyId?: number
  designation?: string
  kycStatus?: string
  sourcingType?: string
  referredByName?: string
  referredByType?: string
  directChildCount: number
  totalDownlineCount: number
  totalApplicationsSubmitted: number
  totalApplicationsApproved: number
  totalDisbursedAmount: number
  createdAt?: string
}

export interface HierarchySearchMatch {
  node: HierarchyNode
  ancestorIds: string[]
  ancestors: HierarchyNode[]
}

export interface PaginatedHierarchyRootsResponse {
  items: HierarchyNode[]
  unknownReferrerItems: HierarchyNode[]
  unknownReferrerCount: number
  total: number
  page: number
  limit: number
  pages: number
}

export interface HierarchyChildrenResponse {
  parentId: string
  children: HierarchyNode[]
}

export interface HierarchySearchResponse {
  matches: HierarchySearchMatch[]
  totalMatches: number
}

const NODE_FIELDS = `
  id
  nodeType
  name
  code
  employeeCode
  companyId
  designation
  kycStatus
  sourcingType
  referredByName
  referredByType
  directChildCount
  totalDownlineCount
  totalApplicationsSubmitted
  totalApplicationsApproved
  totalDisbursedAmount
  createdAt
`

export const hierarchyApi = {
  getRoots: (
    filter: HierarchyFilterType,
    page = 1,
    limit = 20,
    refresh = false,
  ) =>
    gqlFetch<{ getHierarchyRoots: PaginatedHierarchyRootsResponse }>({
      query: `
        query GetHierarchyRoots($filter: HierarchyFilterType!, $page: Int, $limit: Int, $refresh: Boolean) {
          getHierarchyRoots(filter: $filter, page: $page, limit: $limit, refresh: $refresh) {
            items { ${NODE_FIELDS} }
            unknownReferrerItems { ${NODE_FIELDS} }
            unknownReferrerCount
            total
            page
            limit
            pages
          }
        }
      `,
      variables: { filter, page, limit, refresh },
    }).then((res) => res.getHierarchyRoots),

  getChildren: (
    parentId: string,
    parentType: HierarchyNodeType,
    refresh = false,
  ) =>
    gqlFetch<{ getHierarchyChildren: HierarchyChildrenResponse }>({
      query: `
        query GetHierarchyChildren($parentId: String!, $parentType: HierarchyNodeType!, $refresh: Boolean) {
          getHierarchyChildren(parentId: $parentId, parentType: $parentType, refresh: $refresh) {
            parentId
            children { ${NODE_FIELDS} }
          }
        }
      `,
      variables: { parentId, parentType, refresh },
    }).then((res) => res.getHierarchyChildren),

  searchNodes: (
    filter: HierarchyFilterType,
    query: string,
    limit = 25,
    refresh = false,
  ) =>
    gqlFetch<{ searchHierarchyNodes: HierarchySearchResponse }>({
      query: `
        query SearchHierarchyNodes($filter: HierarchyFilterType!, $query: String!, $limit: Int, $refresh: Boolean) {
          searchHierarchyNodes(filter: $filter, query: $query, limit: $limit, refresh: $refresh) {
            totalMatches
            matches {
              ancestorIds
              ancestors { ${NODE_FIELDS} }
              node { ${NODE_FIELDS} }
            }
          }
        }
      `,
      variables: { filter, query, limit, refresh },
    }).then((res) => res.searchHierarchyNodes),
}
