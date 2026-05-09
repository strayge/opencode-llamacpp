import type { ToastClient } from './types'

const DEFAULT_DURATIONS = {
  success: 3000,
  error: 5000,
  warning: 4000,
  info: 3000,
} as const

export class ToastNotifier {
  private client: ToastClient

  constructor(client: ToastClient) {
    this.client = client
  }

  private async show(options: {
    message: string
    title?: string
    variant: 'success' | 'error' | 'warning' | 'info'
    duration?: number
  }): Promise<void> {
    try {
      if (!this.client?.tui?.showToast) {
        console.warn('[opencode-openai-compat] Toast API not available (client.tui.showToast missing)')
        return
      }
      await this.client.tui.showToast({
        body: options,
      })
    } catch (error) {
      console.error(`[opencode-openai-compat] Failed to show ${options.variant} toast`, error)
    }
  }

  async success(message: string, title?: string, duration?: number): Promise<void> {
    await this.show({ message, title, variant: 'success', duration: duration ?? DEFAULT_DURATIONS.success })
  }

  async error(message: string, title?: string, duration?: number): Promise<void> {
    await this.show({ message, title, variant: 'error', duration: duration ?? DEFAULT_DURATIONS.error })
  }

  async warning(message: string, title?: string, duration?: number): Promise<void> {
    await this.show({ message, title, variant: 'warning', duration: duration ?? DEFAULT_DURATIONS.warning })
  }

  async info(message: string, title?: string, duration?: number): Promise<void> {
    await this.show({ message, title, variant: 'info', duration: duration ?? DEFAULT_DURATIONS.info })
  }

  async progress(message: string, title?: string, progress?: number): Promise<void> {
    await this.show({
      message: progress !== undefined ? `${message} (${progress}%)` : message,
      title,
      variant: 'info',
      duration: progress !== undefined ? 0 : 2000,
    })
  }

  async detailed(options: {
    title?: string
    message: string
    variant?: 'info' | 'success' | 'warning' | 'error'
    duration?: number
  }): Promise<void> {
    await this.show({
      message: options.message,
      title: options.title,
      variant: options.variant ?? 'info',
      duration: options.duration,
    })
  }
}
