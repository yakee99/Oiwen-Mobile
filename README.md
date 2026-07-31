# Oiwen Mobile

Oiwen Mobile is the iPhone/iPad beta build for the **新思考** workflow.

It contains only the mobile-safe path:

- HTTPS Oiwen Gateway requests
- current-Vault relative archive under `01Work工作/_Idea`
- explicit **保存原文** and **确认归档** actions

It does not include Codex, OpenCode, local CLI, Node filesystem access, or a DeepSeek API key.

## Install with BRAT

1. Install **Obsidian42 - BRAT** from Obsidian Community Plugins.
2. Run `BRAT: Add a beta plugin for testing`.
3. Enter `yakee99/Oiwen-Mobile`.
4. Enable **Oiwen** in Community Plugins.
5. In Oiwen settings, enter the HTTPS New Thought Gateway URL.

For a private repository, add a GitHub fine-grained read-only token to BRAT before installation.
