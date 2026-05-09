import { ToastNotifier } from '../ui/toast-notifier'
import { validateConfig } from '../utils/validation'
import { enhanceConfig, countProviderModels } from './enhance-config'

export function createConfigHook(toastNotifier: ToastNotifier) {
  return async (config: { provider?: Record<string, { npm?: string; options?: Record<string, unknown>; models?: Record<string, unknown> }> }) => {
    if (config && (Object.isFrozen?.(config) || Object.isSealed?.(config))) {
      return
    }

    const validation = validateConfig(config)
    if (!validation.isValid) {
      toastNotifier.error("Plugin configuration is invalid", "Configuration Error").catch(() => {})
      return
    }

    const timeoutMs = 5000

    try {
      await Promise.race([
        enhanceConfig(config, toastNotifier),
        new Promise<void>((resolve) => {
          setTimeout(() => resolve(), timeoutMs)
        })
      ])
    } catch {
      toastNotifier.warning("Plugin configuration failed", "Configuration Error").catch(() => {})
    }

    const finalModelCount = countProviderModels(config)
    if (finalModelCount > 0) {
      toastNotifier.success(`Loaded ${finalModelCount} models`, "OpenAI Compat").catch(() => {})
    }
  }
}
