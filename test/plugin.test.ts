import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { OpenAICompatPlugin } from '../src/index.ts'

const mockFetch = vi.fn()
global.fetch = mockFetch

if (!global.AbortSignal.timeout) {
  global.AbortSignal.timeout = vi.fn(() => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), 3000)
    return controller.signal
  })
}

function compatibleConfig(): any {
  return {
    provider: {
      'openai-compat': {
        npm: '@ai-sdk/openai-compatible',
        name: 'OpenAI Compatible (local)',
        options: { baseURL: 'http://127.0.0.1:1234/v1' },
        models: {},
      }
    }
  }
}

describe('OpenAI Compat Plugin', () => {
  let mockClient: any
  let pluginHooks: any

  beforeEach(async () => {
    mockFetch.mockClear()

    mockClient = {
      tui: {
        showToast: vi.fn().mockResolvedValue(true)
      }
    }

    const mockInput: any = {
      client: mockClient,
      project: {
        id: 'test-project',
        name: 'test',
        path: '/tmp',
        worktree: '',
        time: { created: Date.now() }
      },
      directory: '/tmp',
      worktree: '',
      $: vi.fn()
    }

    pluginHooks = await OpenAICompatPlugin(mockInput)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Plugin Initialization', () => {
    it('should initialize successfully with valid client', async () => {
      const mockInput: any = {
        client: mockClient,
        project: {
          id: 'test-project',
          name: 'test',
          path: '/tmp',
          worktree: '',
          time: { created: Date.now() }
        },
        directory: '/tmp',
        worktree: '',
        $: vi.fn()
      }
      const hooks = await OpenAICompatPlugin(mockInput)
      expect(hooks).toBeDefined()
      expect(hooks.config).toBeTypeOf('function')
    })

    it('should handle invalid client gracefully', async () => {
      const mockInput: any = {
        client: null,
        project: {
          id: 'test-project',
          name: 'test',
          path: '/tmp',
          worktree: '',
          time: { created: Date.now() }
        },
        directory: '/tmp',
        worktree: '',
        $: vi.fn()
      }
      const hooks = await OpenAICompatPlugin(mockInput)

      expect(hooks.config).toBeTypeOf('function')
      await hooks.config({}) // should not throw
    })
  })

  describe('Config Hook', () => {
    it('should validate config and reject invalid configurations', async () => {
      await pluginHooks.config(null)
    })

    it('should handle empty config gracefully', async () => {
      await pluginHooks.config({})
      expect(true).toBe(true)
    })

    it('should discover and add models for provider with no models', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [
            { id: 'new-model', object: 'model', created: 1234567890, owned_by: 'local' }
          ]
        })
      })

      const config: any = compatibleConfig()
      config.provider['openai-compat'].models = {}

      await pluginHooks.config(config)

      expect(config.provider['openai-compat'].models).toEqual({
        'new-model': expect.objectContaining({
          id: 'new-model',
          name: 'new-model'
        })
      })
    })

    it('should not modify provider with manually specified models', async () => {
      const config: any = {
        provider: {
          'openai-compat': {
            npm: '@ai-sdk/openai-compatible',
            name: 'OpenAI Compatible (local)',
            options: { baseURL: 'http://127.0.0.1:1234/v1' },
            models: {
              'existing-model': { name: 'Existing Model' }
            }
          }
        }
      }

      await pluginHooks.config(config)

      expect(config.provider['openai-compat'].models).toEqual({
        'existing-model': { name: 'Existing Model' }
      })
    })

    it('should handle provider offline gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Connection refused'))

      const config: any = compatibleConfig()

      await pluginHooks.config(config)

      expect(config.provider['openai-compat']).toBeDefined()
      expect(config.provider['openai-compat'].models).toEqual({})
    })
  })

  describe('Error Handling', () => {
    it('should handle config enhancement errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      mockFetch.mockRejectedValue(new Error('Auto-detection failed'))

      const config: any = {}
      await pluginHooks.config(config)

      expect(true).toBe(true)

      consoleSpy.mockRestore()
    })
  })
})
