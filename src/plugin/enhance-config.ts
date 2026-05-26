import { modelStatusCache } from '../cache/model-status-cache'
import { ToastNotifier } from '../ui/toast-notifier'
import { checkOpenAICompatHealth, discoverOpenAICompatModels } from '../utils/openai-compat-api'
import type { OpenAICompatModel } from '../types'
import { findCompatibleProviders, findAllCompatibleProviders, hasCompatibleProvider } from './config/find-compatible'
import { extractContextSize } from '../utils/extract-context-size'

interface ConfigWithProviders {
  provider?: Record<string, {
    npm?: string
    options?: Record<string, unknown>
    models?: Record<string, unknown>
  }>
}

const autoDiscoveredModels = new Set<string>()

function autoKey(providerName: string, modelKey: string): string {
  return `${providerName}:${modelKey}`
}

function normalizeModelKey(id: string): string {
  return /^[a-zA-Z0-9_-]+$/.test(id) ? id : id.replace(/[^a-zA-Z0-9_-]/g, "_")
}

function separateModels(providerName: string, models: Record<string, unknown>): { manual: Record<string, unknown>; auto: Set<string> } {
  const manual: Record<string, unknown> = {}
  const auto = new Set<string>()

  for (const [key, value] of Object.entries(models)) {
    if (autoDiscoveredModels.has(autoKey(providerName, key))) {
      auto.add(key)
    } else {
      manual[key] = value
    }
  }

  return { manual, auto }
}

export async function refreshModels(config: ConfigWithProviders, toastNotifier: ToastNotifier): Promise<{ changed: boolean }> {
  let targets = findCompatibleProviders(config)
  let changed = false

  if (targets.length === 0) {
    if (hasCompatibleProvider(config)) {
      targets = findAllCompatibleProviders(config).filter(({ name, provider }) => {
        if (!provider.models || typeof provider.models !== 'object') return false
        for (const key of Object.keys(provider.models)) {
          if (autoDiscoveredModels.has(autoKey(name, key))) return true
        }
        return false
      })
    } else {
      return { changed }
    }
  }

  for (const { name, provider, baseURL } of targets) {
    const existingModels = provider.models || {}
    const { manual, auto: autoKeys } = separateModels(name, existingModels)

    const isHealthy = await checkOpenAICompatHealth(baseURL)
    if (!isHealthy) {
      if (autoKeys.size > 0) {
        for (const key of autoKeys) {
          autoDiscoveredModels.delete(autoKey(name, key))
        }
        provider.models = { ...manual }
        changed = true
      }
      continue
    }

    let models: OpenAICompatModel[]
    try {
      models = await discoverOpenAICompatModels(baseURL)
    } catch {
      if (autoKeys.size > 0) {
        for (const key of autoKeys) {
          autoDiscoveredModels.delete(autoKey(name, key))
        }
        provider.models = { ...manual }
        changed = true
      }
      continue
    }

    for (const key of [...autoDiscoveredModels]) {
      if (key.startsWith(`${name}:`)) {
        autoDiscoveredModels.delete(key)
      }
    }

    const newAutoKeys = new Set<string>()

    if (models.length > 0) {
      const discoveredModels: Record<string, unknown> = {}

      for (const model of models) {
        const modelKey = normalizeModelKey(model.id)
        const existing = manual[modelKey] ?? manual[model.id]
        if (existing) continue

        const ctxSize = extractContextSize(model)
        const modelConfig: {
          id: string
          name: string
          limit?: { context: number; output: number }
          modalities?: { input: string[]; output: string[] }
        } = {
          id: model.id,
          name: model.id,
        }

        if (ctxSize) {
          modelConfig.limit = { context: ctxSize, output: 16384 }
        }

        // Propagate multimodal capabilities from model architecture
        const arch = model.architecture
        if (arch && arch.input_modalities && arch.output_modalities) {
          modelConfig.modalities = {
            input: arch.input_modalities,
            output: arch.output_modalities,
          }
        }

        discoveredModels[modelKey] = modelConfig
        newAutoKeys.add(modelKey)
      }

      for (const key of newAutoKeys) {
        autoDiscoveredModels.add(autoKey(name, key))
      }

      const newModels = { ...manual, ...discoveredModels }
      if (JSON.stringify(newModels) !== JSON.stringify(provider.models)) {
        provider.models = newModels
        changed = true
      }
    } else {
      if ((provider.models ? Object.keys(provider.models).length : 0) > Object.keys(manual).length) {
        provider.models = { ...manual }
        changed = true
      }
    }

    modelStatusCache.setModels(baseURL, models.map(m => m.id))
  }

  return { changed }
}

export async function enhanceConfig(
  config: ConfigWithProviders,
  toastNotifier: ToastNotifier
): Promise<{ changed: boolean }> {
  try {
    return await refreshModels(config, toastNotifier)
  } catch {
    toastNotifier.warning("Plugin configuration failed", "Configuration Error").catch(() => {})
    return { changed: false }
  }
}

export function countProviderModels(config: ConfigWithProviders): number {
  if (!config?.provider || typeof config.provider !== 'object') return 0
  let count = 0
  for (const prov of Object.values(config.provider)) {
    if (prov && typeof prov === 'object' && prov.models && typeof prov.models === 'object') {
      count += Object.keys(prov.models).length
    }
  }
  return count
}
