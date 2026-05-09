import type { CacheStats } from '../types'

export class ModelStatusCache {
  private cache = new Map<string, {
    models: string[]
    timestamp: number
    ttl: number
  }>()

  private readonly DEFAULT_TTL = 15000
  private readonly MAX_CACHE_SIZE = 200

  async getModels(baseURL: string, fetchFn: () => Promise<string[]>): Promise<string[]> {
    const now = Date.now()
    const cached = this.cache.get(baseURL)

    if (cached && (now - cached.timestamp) < cached.ttl) {
      return cached.models
    }

    try {
      const models = await fetchFn()

      this.cache.set(baseURL, {
        models: [...models],
        timestamp: now,
        ttl: this.DEFAULT_TTL
      })

      if (this.cache.size > this.MAX_CACHE_SIZE) {
        this.cleanup()
      }

      return models
    } catch (error) {
      if (cached) {
        if (now - cached.timestamp > cached.ttl * 5) {
          this.invalidate(baseURL)
        }
        return cached.models
      }
      throw error
    }
  }

  invalidate(baseURL: string): void {
    this.cache.delete(baseURL)
  }

  invalidateAll(): void {
    this.cache.clear()
  }

  async forceRefresh(baseURL: string, fetchFn: () => Promise<string[]>): Promise<string[]> {
    this.invalidate(baseURL)
    return this.getModels(baseURL, fetchFn)
  }

  setModels(baseURL: string, models: string[]): void {
    this.cache.set(baseURL, {
      models: [...models],
      timestamp: Date.now(),
      ttl: this.DEFAULT_TTL,
    })
    if (this.cache.size > this.MAX_CACHE_SIZE) {
      this.cleanup()
    }
  }

  getStats(): CacheStats {
    const now = Date.now()
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.entries()).map(([baseURL, data]) => ({
        baseURL,
        age: now - data.timestamp,
        modelCount: data.models.length,
        ttl: data.ttl
      }))
    }
  }

  private cleanup(): void {
    const now = Date.now()
    const toDelete: string[] = []

    for (const [baseURL, data] of this.cache.entries()) {
      if (now - data.timestamp > data.ttl * 5 || this.cache.size > this.MAX_CACHE_SIZE) {
        toDelete.push(baseURL)
      }
    }

    toDelete.forEach(baseURL => this.cache.delete(baseURL))
  }

  setTTL(baseURL: string, ttl: number): void {
    const cached = this.cache.get(baseURL)
    if (cached) {
      cached.ttl = ttl
    }
  }

  isValid(baseURL: string): boolean {
    const cached = this.cache.get(baseURL)
    const now = Date.now()
    return cached !== undefined && (now - cached.timestamp) < cached.ttl
  }
}

export const modelStatusCache = new ModelStatusCache()
