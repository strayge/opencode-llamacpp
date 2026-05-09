import type { Plugin, PluginInput } from "@opencode-ai/plugin"
import { ToastNotifier } from '../ui/toast-notifier'
import { createConfigHook } from './config-hook'
import { refreshModels } from './enhance-config'

const REFRESH_INTERVAL_MS = 60000

export const OpenAICompatPlugin: Plugin = async (input: PluginInput) => {
  const { client, directory } = input

  if (!client || typeof client !== 'object') {
    return { config: async () => {} }
  }

  const toastNotifier = new ToastNotifier(client)
  let configRef: any = null
  let refreshTimer: ReturnType<typeof setInterval> | null = null
  let isRefreshing = false

  const pushConfig = async (config: any): Promise<boolean> => {
    try {
      const toPush: any = { ...config }
      delete toPush.plugin_origins
      const result: any = await Promise.race([
        client.config.update({ body: toPush, query: { directory } }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
      ])
      if (result?.error) {
        await toastNotifier.detailed({
          title: "Config Error",
          message: "Failed to update config. Check logs for details.",
          variant: "error",
        })
        return false
      }
      return true
    } catch {
      return false
    }
  }

  const startPeriodicRefresh = () => {
    if (refreshTimer || !configRef) return
    refreshTimer = setInterval(async () => {
      if (isRefreshing) return
      isRefreshing = true
      try {
        const { changed } = await refreshModels(configRef, toastNotifier)
        if (changed) {
          pushConfig(configRef).catch(() => {})
        }
      } catch {
        // errors are handled inside refreshModels
      } finally {
        isRefreshing = false
      }
    }, REFRESH_INTERVAL_MS)
  }

  return {
    config: async (config) => {
      configRef = config
      if (refreshTimer) return
      await createConfigHook(toastNotifier)(config)
      startPeriodicRefresh()
    },
  }
}
