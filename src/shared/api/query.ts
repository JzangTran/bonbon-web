import type { paths } from './generated/schema'

/** The query parameters of a GET endpoint, as the backend documents them. */
export type GetQuery<P extends keyof paths> = NonNullable<paths[P] extends { get: { parameters: { query?: infer Q } } } ? Q : never>

/** The optional filters of a list endpoint: its query without paging and the parameters the page already sets itself. */
export type ListFilters<P extends keyof paths, Own extends string = never> = Omit<GetQuery<P>, 'page' | 'size' | Own>
