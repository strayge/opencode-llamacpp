import { normalizeBaseURL } from '../../utils/openai-compat-api'

const OPENAI_COMPAT_NPM = '@ai-sdk/openai-compatible'

interface ProviderConfig {
  npm?: string
  options?: Record<string, unknown>
  models?: Record<string, unknown>
}

interface ConfigWithProviders {
  provider?: Record<string, ProviderConfig>
}

export interface ProviderTarget {
  name: string
  provider: ProviderConfig
  baseURL: string
}

function collectProviders(config: ConfigWithProviders, onlyEmpty: boolean): ProviderTarget[] {
  if (!config.provider || typeof config.provider !== 'object') return []

  const targets: ProviderTarget[] = []

  for (const [key, prov] of Object.entries(config.provider)) {
    if (prov && typeof prov === 'object' && prov.npm === OPENAI_COMPAT_NPM) {
      const hasModels = prov.models && typeof prov.models === 'object' && Object.keys(prov.models).length > 0
      if (!onlyEmpty || !hasModels) {
        const baseURL = normalizeBaseURL(prov.options?.baseURL as string | undefined)
        targets.push({ name: key, provider: prov, baseURL })
      }
    }
  }

  return targets
}

export function findCompatibleProviders(config: ConfigWithProviders): ProviderTarget[] {
  return collectProviders(config, true)
}

export function findAllCompatibleProviders(config: ConfigWithProviders): ProviderTarget[] {
  return collectProviders(config, false)
}

export function hasCompatibleProvider(config: ConfigWithProviders): boolean {
  if (!config.provider || typeof config.provider !== 'object') return false
  for (const prov of Object.values(config.provider)) {
    if (prov && typeof prov === 'object' && prov.npm === OPENAI_COMPAT_NPM) {
      return true
    }
  }
  return false
}