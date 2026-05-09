# opencode-llamacpp

OpenCode plugin for OpenAI-compatible API support with dynamic model discovery.

## Features

- **Dynamic Model Discovery**: Queries the `/v1/models` endpoint to discover available models
- **Smart Model Key Normalization**: Normalizes model IDs to valid JSON keys (replaces special chars with underscores)
- **Context Size Extraction**: Automatically extracts and sets context size limits from model metadata
- **Periodic Refresh**: Refreshes models every 60 seconds to detect changes
- **Model Status Caching**: Reduces API calls with intelligent caching
- **Smart Model Merging**: Distinguishes between auto-discovered and manually configured models
- **Health Monitoring**: Verifies server accessibility and removes stale models when server goes offline
- **Toast Notifications**: Shows success/warning/error states in the UI

## Usage

Add the plugin to your `opencode.json` with a pre-configured `openai-compat` provider:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "opencode-llamacpp@latest"
  ],
  "provider": {
    "openai-compat": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "OpenAI Compatible (local)",
      "options": {
        "baseURL": "http://127.0.0.1:1234/v1"
      }
    }
  }
}
```

The plugin will automatically discover models from your server on startup and periodically refresh them.

### Manual Model Configuration

You can also manually configure specific models:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "opencode-llamacpp@latest"
  ],
  "provider": {
    "openai-compat": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "OpenAI Compatible (local)",
      "options": {
        "baseURL": "http://127.0.0.1:1234/v1"
      },
      "models": {
        "google/gemma-3n-e4b": {
          "id": "google/gemma-3n-e4b",
          "name": "Gemma 3n-e4b (local)"
        }
      }
    }
  }
}
```

Manually configured models are preserved during model refresh. Auto-discovered models are automatically added to your configuration.

## How It Works

1. On OpenCode startup, the plugin's `config` hook is called
2. If an `openai-compat` provider is found with a baseURL, it checks if the server is accessible
3. If accessible, it queries the `/v1/models` endpoint
4. Discovered models are merged with existing configuration (manual models preserved)
5. Context size limits are extracted from model metadata when available
6. A background refresh runs every 60 seconds to detect new/removed models
7. If the server becomes unavailable, auto-discovered models are removed

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
