import type { paths, components } from './generated/schema'

export type ApiPaths = keyof paths

export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete'

type Operation<P extends ApiPaths, M extends HttpMethod> = P extends ApiPaths
  ? M extends keyof paths[P]
    ? paths[P][M]
    : never
  : never

export type ResponseOf<P extends ApiPaths, M extends HttpMethod> =
  Operation<P, M> extends { responses: infer R }
    ? R extends { 200: { content: { 'application/json': infer T } } }
      ? T
      : R extends { 201: { content: { 'application/json': infer T } } }
        ? T
        : R extends { default: { content: { 'application/json': infer T } } }
          ? T
          : never
    : never

export type RequestBodyOf<P extends ApiPaths, M extends HttpMethod> =
  Operation<P, M> extends {
    requestBody: { content: { 'application/json': infer B } }
  }
    ? B
    : never

export type QueryParamsOf<P extends ApiPaths, M extends HttpMethod> =
  Operation<P, M> extends { parameters: { query: infer Q } } ? Q : undefined

export type PathParamsOf<P extends ApiPaths, M extends HttpMethod> =
  Operation<P, M> extends { parameters: { path: infer Pa } } ? Pa : undefined

export type HeaderParamsOf<P extends ApiPaths, M extends HttpMethod> =
  Operation<P, M> extends { parameters: { header: infer H } } ? H : undefined

export type Schema<K extends keyof components['schemas']> = components['schemas'][K]

export type ApiError = {
  error: string
  details?: Array<{ field: string; message: string }>
}
