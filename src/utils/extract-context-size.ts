import type { OpenAICompatModel } from '../types'

export function extractContextSize(model: OpenAICompatModel): number | undefined {
  if (model.status?.args) {
    const args = model.status.args
    for (let i = 0; i < args.length - 1; i++) {
      if (args[i] === '--ctx-size' || args[i] === '-c') {
        const val = parseInt(args[i + 1], 10)
        if (!isNaN(val) && val > 0) return val
      }
    }
  }
  if (model.status?.preset) {
    const match = model.status.preset.match(/ctx-size\s*=\s*(\d+)/)
    if (match) {
      const val = parseInt(match[1], 10)
      if (!isNaN(val) && val > 0) return val
    }
  }
  if (model.loaded_info) {
    const info = model.loaded_info
    const ctxValue = info.n_ctx || info.context_length || info.contextSize
    if (typeof ctxValue === 'number' && ctxValue > 0) return ctxValue
  }
  return undefined
}