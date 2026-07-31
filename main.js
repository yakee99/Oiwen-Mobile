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
    var _a, _b;
    const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, "")}/v1/mobile/thought-pool/respond`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.deviceToken ? { "X-Oiwen-Device-Token": this.deviceToken } : {}
      },
      body: JSON.stringify({
        input: request.input,
        mode: request.mode,
        note_context: (_a = request.noteContext) != null ? _a : [],
        history: (_b = request.history) != null ? _b : []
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

// src/features/thought-pool/ThoughtPoolContextRetriever.ts
var DEFAULT_ROOT2 = "01Work\u5DE5\u4F5C/_Idea";
var MAX_CONTEXT_CARDS = 3;
var MAX_EXCERPT_LENGTH = 1200;
var ThoughtPoolContextRetriever = class {
  constructor(vault, root = DEFAULT_ROOT2) {
    this.vault = vault;
    this.root = root;
  }
  async findRelevant(input) {
    const explicitPaths = extractExplicitPaths(input, this.root);
    if (explicitPaths.length > 0) {
      return this.readContexts(explicitPaths);
    }
    const indexPath = `${this.root}/index.md`;
    if (!await this.vault.exists(indexPath)) return [];
    const terms = searchTerms(input);
    if (terms.length === 0) return [];
    const index = await this.vault.read(indexPath);
    const candidates = extractIndexedPaths(index).filter((path) => path.startsWith(`${this.root}/`)).filter((path) => score(path, terms) > 0).sort((left, right) => score(right, terms) - score(left, terms)).slice(0, MAX_CONTEXT_CARDS);
    return this.readContexts(candidates);
  }
  async readContexts(paths) {
    const contexts = [];
    for (const path of paths.slice(0, MAX_CONTEXT_CARDS)) {
      if (!await this.vault.exists(path)) continue;
      const content = await this.vault.read(path);
      contexts.push({ path, excerpt: content.slice(0, MAX_EXCERPT_LENGTH) });
    }
    return contexts;
  }
};
function extractIndexedPaths(index) {
  return Array.from(index.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)).map((match) => match[1].trim()).filter((path, index2, paths) => path && paths.indexOf(path) === index2);
}
function extractExplicitPaths(input, root) {
  const escapedRoot = root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pathPattern = new RegExp(`(?:\\[\\[)?(${escapedRoot}/[^\\]\\s|]+\\.md)(?:\\|[^\\]]+)?(?:\\]\\])?`, "g");
  return Array.from(input.matchAll(pathPattern)).map((match) => match[1]).filter((path, index, paths) => paths.indexOf(path) === index).slice(0, MAX_CONTEXT_CARDS);
}
function searchTerms(input) {
  var _a, _b;
  const latinTerms = (_a = input.toLowerCase().match(/[a-z0-9]{2,}/g)) != null ? _a : [];
  const chinese = ((_b = input.match(/[\u4e00-\u9fff]/g)) != null ? _b : []).join("");
  const chinesePairs = Array.from({ length: Math.max(0, chinese.length - 1) }, (_, index) => chinese.slice(index, index + 2));
  return Array.from(/* @__PURE__ */ new Set([...latinTerms, ...chinesePairs])).slice(0, 12);
}
function score(path, terms) {
  const value = path.toLowerCase();
  return terms.reduce((total, term) => total + (value.includes(term) ? 1 : 0), 0);
}

// src/mobile/MobileConversationStore.ts
function createMobileConversation(now = Date.now()) {
  return {
    id: `mobile-thought-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: "\u65B0\u601D\u8003",
    createdAt: now,
    updatedAt: now,
    messages: []
  };
}
function conversationHistory(conversation) {
  return conversation.messages.slice(-12).map(({ role, content }) => ({ role, content }));
}
function addMessage(conversation, message, now = Date.now()) {
  conversation.messages.push({
    ...message,
    id: `mobile-message-${now}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now
  });
  conversation.updatedAt = now;
}

// src/mobile/MobileOiwenView.ts
var import_obsidian = require("obsidian");
var MOBILE_OIWEN_VIEW_TYPE = "oiwen-mobile-thought-pool";
var MobileOiwenView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.activeConversationId = null;
    this.inputEl = null;
    this.busy = false;
    this.mode = "light";
  }
  getViewType() {
    return MOBILE_OIWEN_VIEW_TYPE;
  }
  getDisplayText() {
    return "iWen";
  }
  getIcon() {
    return "bot";
  }
  async onOpen() {
    var _a, _b;
    if (this.plugin.getConversations().length === 0) {
      await this.plugin.createConversation();
    }
    this.activeConversationId = (_b = (_a = this.plugin.getConversations()[0]) == null ? void 0 : _a.id) != null ? _b : null;
    this.render();
  }
  render() {
    this.containerEl.empty();
    const root = this.containerEl.createDiv({ cls: "oiwen-mobile-workspace" });
    const conversation = this.activeConversation();
    if (!conversation) return;
    const header = root.createDiv({ cls: "oiwen-mobile-header" });
    header.createSpan({ text: "iWen", cls: "oiwen-mobile-brand" });
    const selector = header.createEl("select", { cls: "oiwen-mobile-conversation-selector" });
    for (const item of this.plugin.getConversations()) {
      const option = selector.createEl("option", { text: item.title });
      option.value = item.id;
      option.selected = item.id === conversation.id;
    }
    selector.addEventListener("change", () => {
      this.activeConversationId = selector.value;
      this.render();
    });
    const addButton = header.createEl("button", { text: "+", cls: "oiwen-mobile-icon-button" });
    addButton.setAttribute("aria-label", "\u65B0\u5EFA\u5BF9\u8BDD");
    addButton.addEventListener("click", () => void this.createConversation());
    const deleteButton = header.createEl("button", { text: "\xD7", cls: "oiwen-mobile-icon-button oiwen-mobile-delete-button" });
    deleteButton.setAttribute("aria-label", "\u5220\u9664\u5F53\u524D\u5BF9\u8BDD");
    deleteButton.addEventListener("click", () => void this.deleteConversation(conversation));
    const modeBar = root.createDiv({ cls: "oiwen-mobile-mode-bar" });
    for (const [mode, label] of [["light", "\u8F7B\u56DE\u5E94"], ["deep", "\u6DF1\u804A"]]) {
      const button = modeBar.createEl("button", { text: label });
      button.toggleClass("is-active", this.mode === mode);
      button.addEventListener("click", () => {
        this.mode = mode;
        this.render();
      });
    }
    const messages = root.createDiv({ cls: "oiwen-mobile-messages" });
    if (conversation.messages.length === 0) {
      messages.createDiv({
        cls: "oiwen-mobile-empty-state",
        text: "\u8BB0\u4E0B\u4E00\u6761\u5C1A\u672A\u6210\u719F\u7684\u60F3\u6CD5\uFF0C\u5148\u804A\u804A\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u5F52\u6863\u3002"
      });
    }
    for (const message of conversation.messages) {
      const bubble = messages.createDiv({ cls: `oiwen-mobile-message oiwen-mobile-message-${message.role}` });
      bubble.createDiv({ cls: "oiwen-mobile-message-content", text: message.content });
      if (message.keyQuestion) {
        bubble.createDiv({ cls: "oiwen-mobile-key-question", text: `\u5173\u952E\u95EE\u9898\uFF1A${message.keyQuestion}` });
      }
      if (message.recommendation === "deepen") {
        bubble.createDiv({
          cls: "oiwen-mobile-recommendation",
          text: "\u5EFA\u8BAE\uFF1A\u7EE7\u7EED\u6DF1\u804A\uFF1B\u5F62\u6210\u660E\u786E\u65B9\u5411\u540E\u518D\u7531\u4F60\u786E\u8BA4\u662F\u5426\u6574\u7406\u4E3A Wayfinder\u3002"
        });
      }
      if (message.draft) {
        const details = bubble.createEl("details", { cls: "oiwen-mobile-draft" });
        details.createEl("summary", { text: "\u67E5\u770B Thought Card \u8349\u7A3F" });
        details.createEl("pre", { text: message.draft.contentMarkdown });
      }
    }
    const actions = root.createDiv({ cls: "oiwen-mobile-actions" });
    const saveRaw = actions.createEl("button", { text: "\u4FDD\u5B58\u539F\u6587" });
    saveRaw.disabled = !conversation.lastInput;
    saveRaw.addEventListener("click", () => void this.saveRawInput(conversation));
    const archive = actions.createEl("button", { text: "\u786E\u8BA4\u5F52\u6863", cls: "mod-cta" });
    archive.disabled = !conversation.latestDraft;
    archive.addEventListener("click", () => void this.archiveConversation(conversation));
    const composer = root.createDiv({ cls: "oiwen-mobile-composer" });
    this.inputEl = composer.createEl("textarea", { attr: { placeholder: "\u6B64\u523B\u6709\u4EC0\u4E48\u60F3\u6CD5\uFF1F" } });
    this.inputEl.rows = 3;
    const send = composer.createEl("button", { text: "\u53D1\u9001", cls: "mod-cta" });
    send.addEventListener("click", () => void this.sendMessage(conversation));
  }
  activeConversation() {
    var _a;
    return (_a = this.plugin.getConversations().find((item) => item.id === this.activeConversationId)) != null ? _a : null;
  }
  async createConversation() {
    var _a;
    const conversation = await this.plugin.createConversation();
    this.activeConversationId = conversation.id;
    this.render();
    (_a = this.inputEl) == null ? void 0 : _a.focus();
  }
  async deleteConversation(conversation) {
    if (!window.confirm(`\u5220\u9664\u201C${conversation.title}\u201D\u53CA\u5176\u4E2D\u7684\u5BF9\u8BDD\u8BB0\u5F55\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u4F1A\u5220\u9664\u5DF2\u5F52\u6863\u7684 Thought Card\u3002`)) return;
    const nextConversation = await this.plugin.deleteConversation(conversation.id);
    this.activeConversationId = nextConversation.id;
    this.render();
  }
  async sendMessage(conversation) {
    var _a, _b;
    const input = (_b = (_a = this.inputEl) == null ? void 0 : _a.value.trim()) != null ? _b : "";
    if (!input || this.busy) return;
    this.busy = true;
    try {
      const response = await this.plugin.getGateway().respond({
        input,
        mode: this.mode,
        history: conversationHistory(conversation),
        noteContext: await this.plugin.getRelatedThoughtContext(input)
      });
      addMessage(conversation, { role: "user", content: input });
      addMessage(conversation, {
        role: "assistant",
        content: response.reflection,
        keyQuestion: response.keyQuestion,
        recommendation: response.recommendation,
        draft: response.draft
      });
      conversation.lastInput = input;
      conversation.latestDraft = response.draft;
      if (conversation.messages.filter((message) => message.role === "user").length === 1) {
        conversation.title = input.slice(0, 24);
      }
      await this.plugin.saveMobileState();
      this.render();
    } catch (error) {
      new import_obsidian.Notice(error instanceof Error ? error.message : "\u65B0\u601D\u8003\u8BF7\u6C42\u5931\u8D25");
    } finally {
      this.busy = false;
    }
  }
  async saveRawInput(conversation) {
    if (!conversation.lastInput) return;
    await this.run(async () => {
      const result = await this.plugin.getArchive().archiveRawInput(conversation.lastInput);
      new import_obsidian.Notice(`\u5DF2\u4FDD\u5B58\u539F\u6587\uFF1A${result.path}`);
    });
  }
  async archiveConversation(conversation) {
    if (!conversation.latestDraft) return;
    await this.run(async () => {
      const result = await this.plugin.getArchive().archiveConfirmedCard(conversation.latestDraft);
      new import_obsidian.Notice(`\u5DF2\u5F52\u6863 Thought Card\uFF1A${result.cardPath}`);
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

// src/mobile/MobileOiwenPlugin.ts
var MobileOiwenPlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { thoughtPoolGatewayUrl: "", thoughtPoolDeviceToken: "" };
    this.conversations = [];
  }
  async onload() {
    const saved = await this.loadData();
    this.settings = { ...this.settings, ...saved };
    this.conversations = Array.isArray(saved == null ? void 0 : saved.conversations) ? saved.conversations : [];
    this.registerView(MOBILE_OIWEN_VIEW_TYPE, (leaf) => new MobileOiwenView(leaf, this));
    this.addRibbonIcon("bot", "\u6253\u5F00 iWen", () => void this.activateWorkspace());
    this.addCommand({
      id: "new-thought",
      name: "\u65B0\u601D\u8003",
      callback: () => void this.activateWorkspace()
    });
    this.addSettingTab(new MobileThoughtPoolSettingTab(this));
  }
  async onunload() {
    await this.app.workspace.detachLeavesOfType(MOBILE_OIWEN_VIEW_TYPE);
  }
  getConversations() {
    return this.conversations;
  }
  async createConversation() {
    const conversation = createMobileConversation();
    this.conversations.unshift(conversation);
    await this.saveMobileState();
    return conversation;
  }
  async deleteConversation(id) {
    var _a;
    const index = this.conversations.findIndex((conversation) => conversation.id === id);
    if (index === -1) return (_a = this.conversations[0]) != null ? _a : await this.createConversation();
    this.conversations.splice(index, 1);
    if (this.conversations.length === 0) {
      this.conversations.push(createMobileConversation());
    }
    await this.saveMobileState();
    return this.conversations[Math.min(index, this.conversations.length - 1)];
  }
  async saveMobileState() {
    await this.saveData({ ...this.settings, conversations: this.conversations });
  }
  getGateway() {
    const gatewayUrl = this.settings.thoughtPoolGatewayUrl.trim();
    const deviceToken = this.settings.thoughtPoolDeviceToken.trim();
    if (!gatewayUrl || !deviceToken) {
      throw new Error("\u8BF7\u5148\u5728 Oiwen \u8BBE\u7F6E\u4E2D\u586B\u5199 Gateway \u5730\u5740\u548C Device Token\u3002");
    }
    return new ThoughtPoolGatewayClient(
      gatewayUrl,
      (input, init) => fetch(input, init),
      deviceToken
    );
  }
  getArchive() {
    return new ThoughtPoolArchiveService(new VaultFileAdapter(this.app));
  }
  async getRelatedThoughtContext(input) {
    return new ThoughtPoolContextRetriever(new VaultFileAdapter(this.app)).findRelevant(input);
  }
  async activateWorkspace() {
    let leaf = this.app.workspace.getLeavesOfType(MOBILE_OIWEN_VIEW_TYPE)[0];
    if (!leaf) {
      const newLeaf = this.app.workspace.getLeaf("tab");
      await newLeaf.setViewState({ type: MOBILE_OIWEN_VIEW_TYPE, active: true });
      leaf = newLeaf;
    }
    await this.app.workspace.revealLeaf(leaf);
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
        await this.plugin.saveMobileState();
      });
    });
    new import_obsidian2.Setting(this.containerEl).setName("\u65B0\u601D\u8003 Device Token").setDesc("\u4E0E Cloudflare Worker \u7684 OIWEN_DEVICE_TOKEN \u4E00\u81F4\uFF1B\u4EC5\u7528\u4E8E\u6B64\u8BBE\u5907\u8BBF\u95EE Gateway\u3002").addText((text) => {
      text.setValue(this.plugin.settings.thoughtPoolDeviceToken).onChange(async (value) => {
        this.plugin.settings.thoughtPoolDeviceToken = value.trim();
        await this.plugin.saveMobileState();
      });
      text.inputEl.type = "password";
    });
  }
};
