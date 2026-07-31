var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/mobile/MobileOiwenPlugin.ts
var MobileOiwenPlugin_exports = {};
__export(MobileOiwenPlugin_exports, {
  default: () => MobileOiwenPlugin
});
module.exports = __toCommonJS(MobileOiwenPlugin_exports);
var import_obsidian2 = require("obsidian");

// src/core/storage/VaultFileAdapter.ts
var VaultFileAdapter = class {
  constructor(app) {
    this.app = app;
    this.writeQueue = Promise.resolve();
  }
  async exists(path) {
    return this.app.vault.adapter.exists(path);
  }
  async read(path) {
    return this.app.vault.adapter.read(path);
  }
  async write(path, content) {
    await this.ensureParentFolder(path);
    await this.app.vault.adapter.write(path, content);
  }
  async append(path, content) {
    await this.ensureParentFolder(path);
    this.writeQueue = this.writeQueue.then(async () => {
      if (await this.exists(path)) {
        const existing = await this.read(path);
        await this.app.vault.adapter.write(path, existing + content);
      } else {
        await this.app.vault.adapter.write(path, content);
      }
    }).catch(() => {
    });
    await this.writeQueue;
  }
  async delete(path) {
    if (await this.exists(path)) {
      await this.app.vault.adapter.remove(path);
    }
  }
  /** Fails silently if non-empty or missing. */
  async deleteFolder(path) {
    try {
      if (await this.exists(path)) {
        await this.app.vault.adapter.rmdir(path, false);
      }
    } catch (e) {
    }
  }
  async listFiles(folder) {
    if (!await this.exists(folder)) {
      return [];
    }
    const listing = await this.app.vault.adapter.list(folder);
    return listing.files;
  }
  /** List subfolders in a folder. Returns relative paths from the folder. */
  async listFolders(folder) {
    if (!await this.exists(folder)) {
      return [];
    }
    const listing = await this.app.vault.adapter.list(folder);
    return listing.folders;
  }
  /** Recursively list all files in a folder and subfolders. */
  async listFilesRecursive(folder) {
    const allFiles = [];
    const processFolder = async (currentFolder) => {
      if (!await this.exists(currentFolder)) return;
      const listing = await this.app.vault.adapter.list(currentFolder);
      allFiles.push(...listing.files);
      for (const subfolder of listing.folders) {
        await processFolder(subfolder);
      }
    };
    await processFolder(folder);
    return allFiles;
  }
  async ensureParentFolder(filePath) {
    const folder = filePath.substring(0, filePath.lastIndexOf("/"));
    if (folder && !await this.exists(folder)) {
      await this.ensureFolder(folder);
    }
  }
  /** Ensure a folder exists, creating it and parent folders if needed. */
  async ensureFolder(path) {
    if (await this.exists(path)) return;
    const parts = path.split("/").filter(Boolean);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      if (!await this.exists(current)) {
        await this.app.vault.adapter.mkdir(current);
      }
    }
  }
  /** Rename/move a file. */
  async rename(oldPath, newPath) {
    await this.app.vault.adapter.rename(oldPath, newPath);
  }
  async stat(path) {
    try {
      const stat = await this.app.vault.adapter.stat(path);
      if (!stat) return null;
      return { mtime: stat.mtime, size: stat.size };
    } catch (e) {
      return null;
    }
  }
};

// src/features/thought-pool/ThoughtPoolArchiveService.ts
var DEFAULT_ROOT = "01Work\u5DE5\u4F5C/_Idea";
var CARD_FOLDERS = {
  seed: "active",
  incubating: "incubating",
  validating: "validating",
  "strategic-candidate": "active",
  routed: "routed",
  dormant: "dormant"
};
var ThoughtPoolArchiveError = class extends Error {
  constructor(message, cardPath) {
    super(message);
    this.cardPath = cardPath;
    this.name = "ThoughtPoolArchiveError";
  }
};
var ThoughtPoolArchiveService = class {
  constructor(vault, root = DEFAULT_ROOT) {
    this.vault = vault;
    this.root = normalizeVaultRelativePath(root);
  }
  async archiveRawInput(input) {
    const path = this.path("\u65B0\u601D\u8003.md");
    await this.vault.write(path, input);
    return { path };
  }
  async archiveConfirmedCard(draft) {
    const cardPath = this.path(`${CARD_FOLDERS[draft.status]}/${toSlug(draft.title)}.md`);
    await this.vault.write(cardPath, draft.contentMarkdown);
    try {
      await this.vault.append(this.path("index.md"), `
- [[${cardPath}]]
`);
      await this.vault.append(this.path("log.md"), `
- ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}\uFF1A\u5F52\u6863 [[${cardPath}]]
`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new ThoughtPoolArchiveError(`Thought Card \u5DF2\u5199\u5165\uFF0C\u4F46\u7D22\u5F15\u6216\u65E5\u5FD7\u66F4\u65B0\u5931\u8D25\uFF1A${detail}`, cardPath);
    }
    return { cardPath };
  }
  path(child) {
    return `${this.root}/${normalizeVaultRelativePath(child)}`;
  }
};
function normalizeVaultRelativePath(path) {
  const normalized = path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (!normalized || normalized.startsWith("/") || /^[A-Za-z]:\//.test(normalized)) {
    throw new Error("\u8DEF\u5F84\u5FC5\u987B\u662F\u5F53\u524D Vault \u5185\u7684\u975E\u7A7A\u76F8\u5BF9\u8DEF\u5F84");
  }
  const parts = normalized.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) {
    throw new Error("\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B\u7A7A\u6BB5\u3001. \u6216 ..");
  }
  return normalized;
}
function toSlug(title) {
  const slug = title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  if (!slug) throw new Error("Thought Card \u6807\u9898\u65E0\u6CD5\u751F\u6210\u5B89\u5168\u6587\u4EF6\u540D");
  return slug;
}

// src/features/thought-pool/ThoughtPoolGatewayClient.ts
var ThoughtPoolGatewayClient = class {
  constructor(baseUrl, fetcher, deviceToken = "") {
    this.baseUrl = baseUrl;
    this.fetcher = fetcher;
    this.deviceToken = deviceToken;
  }
  async respond(request) {
    var _a;
    const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, "")}/v1/mobile/thought-pool/respond`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.deviceToken ? { "X-Oiwen-Device-Token": this.deviceToken } : {}
      },
      body: JSON.stringify({
        input: request.input,
        mode: request.mode,
        note_context: (_a = request.noteContext) != null ? _a : []
      })
    });
    if (!response.ok) {
      throw new Error(`Oiwen Gateway \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
    }
    return parseResponse(await response.json());
  }
};
function parseResponse(value) {
  if (!isRecord(value) || !isRecord(value.draft)) {
    throw new Error("Oiwen Gateway \u8FD4\u56DE\u4E86\u65E0\u6548\u7684\u65B0\u601D\u8003\u54CD\u5E94");
  }
  if (typeof value.reflection !== "string" || typeof value.key_question !== "string" || !isRecommendation(value.recommendation) || typeof value.draft.title !== "string" || !isStatus(value.draft.status) || typeof value.draft.content_markdown !== "string" || typeof value.skill_version !== "string") {
    throw new Error("Oiwen Gateway \u8FD4\u56DE\u4E86\u4E0D\u5B8C\u6574\u7684\u65B0\u601D\u8003\u54CD\u5E94");
  }
  return {
    reflection: value.reflection,
    keyQuestion: value.key_question,
    recommendation: value.recommendation,
    draft: { title: value.draft.title, status: value.draft.status, contentMarkdown: value.draft.content_markdown },
    skillVersion: value.skill_version
  };
}
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
function isRecommendation(value) {
  return value === "keep" || value === "deepen" || value === "discard";
}
function isStatus(value) {
  return value === "seed" || value === "incubating" || value === "validating" || value === "strategic-candidate" || value === "routed" || value === "dormant";
}

// src/features/thought-pool/ThoughtPoolModal.ts
var import_obsidian = require("obsidian");
var ThoughtPoolModal = class extends import_obsidian.Modal {
  constructor(app, workflow) {
    super(app);
    this.workflow = workflow;
    this.input = null;
    this.outputEl = null;
    this.saveRawButton = null;
    this.confirmButton = null;
    this.busy = false;
  }
  onOpen() {
    this.setTitle("\u65B0\u601D\u8003");
    this.modalEl.addClass("oiwen-thought-pool-modal");
    const inputSection = this.contentEl.createDiv({ cls: "oiwen-thought-pool-section" });
    inputSection.createEl("label", { text: "\u6B64\u523B\u60F3\u6CD5" });
    this.input = inputSection.createEl("textarea");
    this.input.rows = 6;
    this.input.placeholder = "\u5148\u8BB0\u4E0B\u4E00\u4E2A\u5C1A\u672A\u6210\u719F\u7684\u5FF5\u5934\u2026\u2026";
    const actions = this.contentEl.createDiv({ cls: "oiwen-thought-pool-actions" });
    const reflectButton = actions.createEl("button", { text: "\u8F7B\u56DE\u5E94", cls: "mod-cta" });
    reflectButton.addEventListener("click", () => void this.reflect());
    this.saveRawButton = actions.createEl("button", { text: "\u4FDD\u5B58\u539F\u6587" });
    this.saveRawButton.addEventListener("click", () => void this.saveRawInput());
    this.confirmButton = actions.createEl("button", { text: "\u786E\u8BA4\u5F52\u6863" });
    this.confirmButton.disabled = true;
    this.confirmButton.addEventListener("click", () => void this.confirmArchive());
    this.outputEl = this.contentEl.createDiv({ cls: "oiwen-thought-pool-output" });
    this.outputEl.setText("\u56DE\u5E94\u548C Thought Card \u8349\u7A3F\u53EA\u4F1A\u6682\u5B58\u4E8E\u6B64\uFF1B\u786E\u8BA4\u5F52\u6863\u524D\u4E0D\u4F1A\u521B\u5EFA\u5361\u7247\u3002");
  }
  onClose() {
    this.contentEl.empty();
  }
  async reflect() {
    var _a, _b;
    const input = (_b = (_a = this.input) == null ? void 0 : _a.value) != null ? _b : "";
    await this.run(async () => {
      var _a2, _b2, _c, _d;
      const response = await this.workflow.reflect({ input, mode: "light" });
      (_a2 = this.outputEl) == null ? void 0 : _a2.empty();
      (_b2 = this.outputEl) == null ? void 0 : _b2.createEl("p", { text: response.reflection });
      (_c = this.outputEl) == null ? void 0 : _c.createEl("p", { text: `\u5173\u952E\u95EE\u9898\uFF1A${response.keyQuestion}` });
      (_d = this.outputEl) == null ? void 0 : _d.createEl("pre", { text: response.draft.contentMarkdown });
      if (this.confirmButton) this.confirmButton.disabled = false;
    });
  }
  async saveRawInput() {
    await this.run(async () => {
      const result = await this.workflow.saveRawInput();
      new import_obsidian.Notice(`\u5DF2\u4FDD\u5B58\u539F\u6587\uFF1A${result.path}`);
    });
  }
  async confirmArchive() {
    await this.run(async () => {
      const result = await this.workflow.confirmArchive();
      new import_obsidian.Notice(`\u5DF2\u5F52\u6863 Thought Card\uFF1A${result.cardPath}`);
      this.close();
    });
  }
  async run(action) {
    if (this.busy) return;
    this.busy = true;
    try {
      await action();
    } catch (error) {
      new import_obsidian.Notice(error instanceof Error ? error.message : "\u65B0\u601D\u8003\u64CD\u4F5C\u5931\u8D25");
    } finally {
      this.busy = false;
    }
  }
};

// src/features/thought-pool/ThoughtPoolWorkflowController.ts
var ThoughtPoolWorkflowController = class {
  constructor(gateway, archive) {
    this.gateway = gateway;
    this.archive = archive;
    this.currentInput = "";
    this.currentDraft = null;
  }
  async reflect(request) {
    const input = request.input.trim();
    if (!input) throw new Error("\u8BF7\u5148\u8F93\u5165\u4E00\u4E2A\u60F3\u6CD5");
    const response = await this.gateway.respond({ ...request, input });
    this.currentInput = input;
    this.currentDraft = response.draft;
    return response;
  }
  async saveRawInput() {
    if (!this.currentInput) throw new Error("\u6CA1\u6709\u53EF\u4FDD\u5B58\u7684\u539F\u6587");
    return this.archive.archiveRawInput(this.currentInput);
  }
  async confirmArchive() {
    if (!this.currentDraft) throw new Error("\u8BF7\u5148\u83B7\u5F97\u5E76\u67E5\u770B Thought Card \u8349\u7A3F\uFF0C\u518D\u786E\u8BA4\u5F52\u6863");
    return this.archive.archiveConfirmedCard(this.currentDraft);
  }
  getDraft() {
    return this.currentDraft;
  }
};

// src/mobile/MobileOiwenPlugin.ts
var MobileOiwenPlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { thoughtPoolGatewayUrl: "", thoughtPoolDeviceToken: "" };
  }
  async onload() {
    this.settings = {
      ...this.settings,
      ...await this.loadData()
    };
    this.addCommand({
      id: "new-thought",
      name: "\u65B0\u601D\u8003",
      callback: () => this.openThoughtPool()
    });
    this.addSettingTab(new MobileThoughtPoolSettingTab(this));
  }
  async saveMobileSettings() {
    await this.saveData(this.settings);
  }
  openThoughtPool() {
    const gatewayUrl = this.settings.thoughtPoolGatewayUrl.trim();
    if (!gatewayUrl) {
      new import_obsidian2.Notice("\u8BF7\u5148\u5728 Oiwen \u8BBE\u7F6E\u4E2D\u586B\u5199\u65B0\u601D\u8003 Gateway \u5730\u5740\u3002");
      return;
    }
    const deviceToken = this.settings.thoughtPoolDeviceToken.trim();
    if (!deviceToken) {
      new import_obsidian2.Notice("\u8BF7\u5148\u5728 Oiwen \u8BBE\u7F6E\u4E2D\u586B\u5199\u65B0\u601D\u8003 Device Token\u3002");
      return;
    }
    const gateway = new ThoughtPoolGatewayClient(
      gatewayUrl,
      (input, init) => fetch(input, init),
      deviceToken
    );
    const archive = new ThoughtPoolArchiveService(new VaultFileAdapter(this.app));
    new ThoughtPoolModal(this.app, new ThoughtPoolWorkflowController(gateway, archive)).open();
  }
};
var MobileThoughtPoolSettingTab = class extends import_obsidian2.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  display() {
    this.containerEl.empty();
    new import_obsidian2.Setting(this.containerEl).setName("\u65B0\u601D\u8003 Gateway \u5730\u5740").setDesc("\u4EC5\u586B\u5199 HTTPS Gateway \u5730\u5740\uFF1BDeepSeek API Key \u59CB\u7EC8\u53EA\u4FDD\u5B58\u5728 Gateway\u3002").addText((text) => {
      text.setPlaceholder("https://gateway.example").setValue(this.plugin.settings.thoughtPoolGatewayUrl).onChange(async (value) => {
        this.plugin.settings.thoughtPoolGatewayUrl = value.trim();
        await this.plugin.saveMobileSettings();
      });
    });
    new import_obsidian2.Setting(this.containerEl).setName("\u65B0\u601D\u8003 Device Token").setDesc("\u4E0E Cloudflare Worker \u7684 OIWEN_DEVICE_TOKEN \u4E00\u81F4\uFF1B\u4EC5\u7528\u4E8E\u6B64\u8BBE\u5907\u8BBF\u95EE Gateway\u3002").addText((text) => {
      text.setValue(this.plugin.settings.thoughtPoolDeviceToken).onChange(async (value) => {
        this.plugin.settings.thoughtPoolDeviceToken = value.trim();
        await this.plugin.saveMobileSettings();
      });
      text.inputEl.type = "password";
    });
  }
};
