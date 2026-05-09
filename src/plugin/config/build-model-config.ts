import type { OpenAICompatModel } from '../../types'
import { extractContextSize } from '../../utils/extract-context-size'

interface BuildModelConfigOptions {
  model: OpenAICompatModel
  existingModels: Record<string, unknown> | undefined
}

export function buildModelConfig({ model, existingModels }: BuildModelConfigOptions): { id: string; name: string; limit?: { context: number; output: number } } | null {
  let modelKey = model.id
  if (!/^[a-zA-Z0-9_-]+$/.test(modelKey)) {
    modelKey = model.id.replace(/[^a-zA-Z0-9_-]/g, "_")
  }

  const existing = (existingModels ?? {})[modelKey] ?? (existingModels ?? {})[model.id]
  if (existing) return null

  const ctxSize = extractContextSize(model)
  const config: { id: string; name: string; limit?: { context: number; output: number } } = {
    id: model.id,
    name: model.id,
  }

  if (ctxSize) {
    config.limit = { context: ctxSize, output: 16384 }
  }

  return config
}
