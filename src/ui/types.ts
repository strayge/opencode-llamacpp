export interface ToastClient {
  tui?: {
    showToast?: (options: {
      body: {
        title?: string
        message: string
        variant: 'success' | 'error' | 'warning' | 'info'
        duration?: number
      }
    }) => Promise<void | unknown>
  }
}
