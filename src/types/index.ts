export interface OpenAICompatModel {
  id: string
  object: string
  created: number
  owned_by: string
  aliases?: string[]
  tags?: string[]
  status?: {
    value: string
    args?: string[]
    preset?: string
    exit_code?: number
    failed?: boolean
  }
  loaded_info?: Record<string, any>
  [key: string]: any
}

export interface OpenAICompatModelsResponse {
  object: string
  data: OpenAICompatModel[]
}

export type ModelType = 'chat' | 'embedding' | 'unknown'

export interface CacheStats {
  size: number
  entries: Array<{
    baseURL: string
    age: number
    modelCount: number
    ttl: number
  }>
}
