import type { ValidationResult } from './validation-result'

interface ConfigWithProviders {
  provider?: Record<string, {
    npm?: string
    name?: string
    options?: Record<string, unknown>
    models?: unknown
  }>
}

export function validateConfig(config: ConfigWithProviders): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!config || typeof config !== 'object') {
    errors.push('Config must be an object')
    return { isValid: false, errors, warnings }
  }

  if (config.provider && typeof config.provider === 'object') {
    for (const [key, prov] of Object.entries(config.provider)) {
      if (prov && typeof prov === 'object' && prov.npm === '@ai-sdk/openai-compatible') {
        if (!prov.name) {
          warnings.push(`Provider '${key}' missing name field`)
        }
        if (!prov.options) {
          warnings.push(`Provider '${key}' missing options field`)
        } else {
          if (!prov.options.baseURL) {
            warnings.push(`Provider '${key}' missing baseURL`)
          } else if (typeof prov.options.baseURL !== 'string') {
            errors.push(`Provider '${key}' baseURL must be a string`)
          } else if (!isValidURL(prov.options.baseURL)) {
            warnings.push(`Provider '${key}' baseURL may be invalid`)
          }
        }

        if (prov.models && typeof prov.models !== 'object') {
          errors.push(`Provider '${key}' models must be an object`)
        }
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

function isValidURL(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}