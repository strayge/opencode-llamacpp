export interface OpenCodeModelConfig {
  id: string
  name: string
  organizationOwner?: string
  limit?: {
    context: number
  }
  modalities?: {
    input: string[]
    output: string[]
  }
  [key: string]: unknown
}

export interface OpenCodeProviderOptions {
  baseURL?: string
  [key: string]: unknown
}

export interface OpenCodeProviderConfig {
  npm?: string
  name?: string
  options?: OpenCodeProviderOptions
  models?: Record<string, OpenCodeModelConfig>
  [key: string]: unknown
}

export interface OpenCodeConfig {
  provider?: Record<string, OpenCodeProviderConfig>
  [key: string]: unknown
}

export interface ProviderTarget {
  name: string
  provider: OpenCodeProviderConfig
  baseURL: string
}