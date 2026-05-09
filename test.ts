// Test script to verify the plugin exports correctly
import { OpenAICompatPlugin } from "./src/index.ts"

console.log("Plugin loaded successfully!")
console.log("Plugin type:", typeof OpenAICompatPlugin)

// Test that it's a function
if (typeof OpenAICompatPlugin === "function") {
  console.log("✓ Plugin is a function")
} else {
  console.error("✗ Plugin is not a function")
  process.exit(1)
}

// Test that it can be called (mock input)
const mockInput = {
  client: {} as any,
  project: {} as any,
  directory: "/tmp",
  worktree: "/tmp",
  $: {} as any,
}

OpenAICompatPlugin(mockInput)
  .then((hooks) => {
    console.log("✓ Plugin initializes successfully")
    console.log("Hooks returned:", Object.keys(hooks))
    
    if (hooks.config) {
      console.log("✓ Config hook exists")
    } else {
      console.error("✗ Config hook missing")
      process.exit(1)
    }
    
    if (hooks['chat.params']) {
      console.log("✓ Chat params hook exists")
    } else {
      console.error("✗ Chat params hook missing")
      process.exit(1)
    }
    
    console.log("\n✅ All tests passed!")
  })
  .catch((error) => {
    console.error("✗ Plugin initialization failed:", error)
    process.exit(1)
  })
