import type { OpenAICompatModel, OpenAICompatModelsResponse } from '../types'

const MODELS_ENDPOINT = "/v1/models"

export function normalizeBaseURL(baseURL: string = ""): string {
  let normalized = baseURL.replace(/\/+$/, '')
  if (normalized.endsWith('/v1')) {
    normalized = normalized.slice(0, -3)
  }
  return normalized
}

export function buildAPIURL(baseURL: string, endpoint: string = MODELS_ENDPOINT): string {
  return `${normalizeBaseURL(baseURL)}${endpoint}`
}

export async function checkOpenAICompatHealth(baseURL: string = ""): Promise<boolean> {
  try {
    const response = await fetch(buildAPIURL(baseURL), {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    })
    return response.ok
  } catch {
    return false
  }
}

export async function discoverOpenAICompatModels(baseURL: string = ""): Promise<OpenAICompatModel[]> {
  try {
    const response = await fetch(buildAPIURL(baseURL), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(3000),
    })

    if (!response.ok) {
      return []
    }

    const data = (await response.json()) as OpenAICompatModelsResponse
    return data.data ?? []
  } catch (error) {
    throw new Error(`Failed to discover models: ${error instanceof Error ? error.message : String(error)}`)
  }
}
