import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";

function styleDeclaration() {
  const values = new Map();
  const priorities = new Map();
  return {
    priorities, values,
    getPropertyValue(name) { return values.get(name) || ""; },
    getPropertyPriority(name) { return priorities.get(name) || ""; },
    setProperty(name, value, priority = "") {
      values.set(name, String(value));
      if (priority) priorities.set(name, String(priority));
      else priorities.delete(name);
    },
    removeProperty(name) { values.delete(name); priorities.delete(name); },
    [Symbol.iterator]() { return values.keys(); },
  };
}

function classList(initial) {
  const values = new Set(initial);
  const writes = [];
  return {
    values,
    writes,
    contains(value) { return values.has(value); },
    add(...names) { writes.push(["add", ...names]); names.forEach((name) => values.add(name)); },
    remove(...names) { writes.push(["remove", ...names]); names.forEach((name) => values.delete(name)); },
    toggle(name, enabled) { writes.push(["toggle", name, enabled]); if (enabled) values.add(name); else values.delete(name); },
  };
}

function makeFixture({
  nativeAppearance = "dark", settings = false, settingsPanel = false, adopted = true,
  generic = false, genericComposer = true, genericHome = false, genericSearch = false,
  modernMessages = false, modernComposerLayout = false,
  transcriptLayout = false, overlayLayout = false, overlayKind = "menu", idleScheduling = false,
  videoPlayReject = false, deferFirstVideoPlay = false, cachedFrost = false, frostEncodeFail = false, workComposer = false,
  pathname = "/index.html", initialRoute = "",
} = {}) {
  const attrs = new Map();
  const rootStyle = styleDeclaration();
  const rootClasses = classList([nativeAppearance === "dark" ? "electron-dark" : "electron-light"]);
  const nodes = new Map();
  const domNodes = new Set();
  const selectorNodes = new Map();
  const queryCounts = new Map();
  const observers = [];
  const timers = new Map();
  const intervals = new Map();
  const idleCallbacks = new Map();
  const listeners = new Map();
  const revoked = [];
  const canvasOperations = [];
  let deferredVideoReject = null;
  let videoPlayCalls = 0;
  let videoPauseCalls = 0;
  let videoLoadCalls = 0;
  let videoSourceWrites = 0;
  let nextId = 0;
  let nextBlob = 0;
  const attributesFor = (values) => [...values].map(([name, value]) => ({ name, value }));
  const makeDomNode = (name, parentElement = null, values = new Map(), matchedSelectors = []) => {
    const selectorMatches = new Set(matchedSelectors);
    const node = {
      name,
      parentElement,
      get children() { return [...domNodes].filter(child => child.parentElement === node); },
      style: styleDeclaration(),
      get attributes() { return attributesFor(values); },
      getAttribute(attribute) { return values.get(attribute) ?? null; },
      hasAttribute(attribute) { return values.has(attribute); },
      setAttribute(attribute, value) { values.set(attribute, String(value)); },
      removeAttribute(attribute) { values.delete(attribute); },
      appendChild(child) { child.parentElement = node; return child; },
      matches(selector) { return selectorMatches.has(selector); },
      closest(selector) {
        let current = node;
        while (current) {
          if (current.matches?.(selector)) return current;
          current = current.parentElement;
        }
        return null;
      },
      contains(candidate) {
        let current = candidate;
        while (current) {
          if (current === node) return true;
          current = current.parentElement;
        }
        return false;
      },
      querySelector(selector) {
        return [...domNodes].find((candidate) =>
          candidate !== node && node.contains(candidate) && candidate.matches?.(selector),
        ) || null;
      },
    };
    domNodes.add(node);
    return node;
  };
  const root = makeDomNode("root", null, attrs);
  root.classList = rootClasses;
  root.style = rootStyle;
  root.appendChild = (node) => {
    node.parentElement = root;
    if (node.id) nodes.set(node.id, node);
    return node;
  };
  const body = makeDomNode("body", root);
  body.appendChild = (node) => {
    node.parentElement = body;
    if (node.id) nodes.set(node.id, node);
    return node;
  };
  const register = (selector, node) => {
    const current = selectorNodes.get(selector) || [];
    current.push(node);
    selectorNodes.set(selector, current);
  };
  const partFixtures = {};
  if (!settings && !settingsPanel && generic) {
    const mainSelector = 'main, [role="main"]';
    const inputSelector = 'textarea, [contenteditable="true"], [role="textbox"]';
    const sidebarSelector = 'aside, nav[aria-label]';
    const composerSelector = '[data-testid*="composer" i], [data-testid*="prompt" i], ' +
      '[class*="composer" i], [class*="prompt" i]';
    const composerLayoutRootSelector = '[class*="_ComposerLayoutRoot_"]';
    const overlaySelector = '[role="dialog"], [aria-modal="true"]';
    partFixtures.shell = makeDomNode("generic-shell", body);
    partFixtures.sidebar = makeDomNode("generic-sidebar", partFixtures.shell, new Map(), [sidebarSelector]);
    partFixtures.main = makeDomNode("generic-main", partFixtures.shell, new Map(), [mainSelector]);
    if (genericComposer) {
      partFixtures.composer = makeDomNode(
        "generic-composer", partFixtures.main, new Map(),
        [modernComposerLayout ? composerLayoutRootSelector : composerSelector],
      );
      const inputParent = modernComposerLayout
        ? (partFixtures.composerFooter = makeDomNode(
          "generic-composer-footer", partFixtures.composer, new Map(), [composerSelector],
        ))
        : partFixtures.composer;
      partFixtures.input = makeDomNode("generic-input", inputParent, new Map(), [inputSelector]);
    }
    partFixtures.unrelatedAside = makeDomNode(
      "generic-content-aside", partFixtures.main, new Map(), [sidebarSelector],
    );
    partFixtures.dialog = makeDomNode("generic-dialog", partFixtures.main, new Map(), [overlaySelector]);
    partFixtures.dialogInput = makeDomNode(
      "generic-dialog-input", partFixtures.dialog, new Map(), [inputSelector],
    );
    if (genericSearch) {
      partFixtures.searchForm = makeDomNode("generic-search-form", partFixtures.main, new Map(), ["form"]);
      partFixtures.searchInput = makeDomNode(
        "generic-search-input", partFixtures.searchForm, new Map(), [inputSelector],
      );
    }
    register(mainSelector, partFixtures.main);
    if (genericSearch) register(inputSelector, partFixtures.searchInput);
    if (genericComposer) register(inputSelector, partFixtures.input);
    register(inputSelector, partFixtures.dialogInput);
    register(sidebarSelector, partFixtures.sidebar);
    register(sidebarSelector, partFixtures.unrelatedAside);
    if (genericHome) {
      partFixtures.homeIcon = makeDomNode("generic-home-icon", partFixtures.main);
      register('[data-testid="home-icon"]', partFixtures.homeIcon);
      register('[role="main"]:has([data-testid="home-icon"])', partFixtures.main);
      register('[role="main"]', partFixtures.main);
    }
  } else if (!settings && !settingsPanel) {
    partFixtures.sidebar = makeDomNode("sidebar", body);
    partFixtures.main = makeDomNode("main", body, new Map(), ['main, [role="main"]']);
    partFixtures.header = makeDomNode("header", body);
    partFixtures.home = makeDomNode("home", partFixtures.main);
    partFixtures.homeHero = makeDomNode("home-hero", partFixtures.home);
    partFixtures.homeIcon = makeDomNode("home-icon", partFixtures.homeHero);
    partFixtures.projectList = makeDomNode("project-list", partFixtures.home);
    partFixtures.thread = makeDomNode("thread", partFixtures.main);
    partFixtures.legacyMessage = makeDomNode("legacy-message", partFixtures.thread);
    partFixtures.userMessage = makeDomNode(
      "user-message", partFixtures.thread,
      new Map([["data-local-conversation-user-anchor", "true"]]),
    );
    partFixtures.userMessageBubble = makeDomNode(
      "user-message-bubble", partFixtures.userMessage, new Map(),
      ['[class*="max-w-"][class*="rounded-2xl"][class*="text-start"]'],
    );
    partFixtures.assistantMessage = makeDomNode(
      "assistant-message", partFixtures.thread,
      new Map([["data-local-conversation-final-assistant", "true"]]),
    );
    partFixtures.composer = makeDomNode("composer", partFixtures.main);
    partFixtures.composerToolbar = makeDomNode("composer-toolbar", partFixtures.composer);
    register("aside.app-shell-left-panel", partFixtures.sidebar);
    register("main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"])", partFixtures.main);
    register("header:is(.app-header-tint, [data-app-shell-header-edge-scroll], [class*=\"_Header_\"])", partFixtures.header);
    register('[data-testid="home-icon"]', partFixtures.homeIcon);
    register('[data-feature="game-source"]', partFixtures.homeHero);
    register('[role="main"]:has([data-testid="home-icon"])', partFixtures.home);
    register('[role="main"]', partFixtures.home);
    register(".group\\/project-selector", partFixtures.projectList);
    register(".thread-scroll-container", partFixtures.thread);
    const messageSelector =
      ':is([data-message-author-role], [data-local-conversation-user-anchor], [data-local-conversation-final-assistant])';
    register(messageSelector, partFixtures.legacyMessage);
    if (modernMessages) {
      register(messageSelector, partFixtures.userMessage);
      register(messageSelector, partFixtures.assistantMessage);
    }
    register(':is(.composer-surface-chrome, [class*="_ComposerLayoutRoot_"], [data-composer-surface-variant][data-composer-radius-variant])', partFixtures.composer);
    register(':is(.composer-surface-chrome [class*="_footer_"], [class*="_ComposerLayoutRoot_"] [class*="_ComposerLayoutFooter_"], [data-composer-surface-variant][data-composer-radius-variant] :is([data-composer-footer-responsive], [class*="_ComposerLayoutFooter_"], [class*="_footer_"]))', partFixtures.composerToolbar);
  }
  if (transcriptLayout) {
    const thread = partFixtures.thread, composer = partFixtures.composer;
    composer.parentElement = thread;
    thread.scrollTop = 0;
    const originalMatches = thread.matches;
    thread.matches = selector => selector === '.thread-scroll-container, [data-ds-part="thread"]' || originalMatches(selector);
    const handlers = new Map();
    thread.addEventListener = (name, fn) => handlers.set(name, fn);
    thread.removeEventListener = (name, fn) => { if (handlers.get(name) === fn) handlers.delete(name); };
    partFixtures.clipScroll = () => handlers.get("scroll")?.();
    partFixtures.clipHandlers = handlers;
    const transcriptSelector = transcriptLayout === "semantic"
      ? '[data-thread-user-message-navigation-content]'
      : '[data-transcript-content], [class*="_transcriptContent_"], [class*="transcriptContent-"]';
    const content = partFixtures.transcript = makeDomNode("transcript", thread, new Map(), [transcriptSelector]);
    content.style.setProperty("clip-path", "inset(1px)");
    content.getBoundingClientRect = () => ({ top: 100 - thread.scrollTop, height: 1000 });
    partFixtures.inputTop = 700;
    composer.getBoundingClientRect = () => ({ top: partFixtures.inputTop, height: 80 });
  }
  if (overlayLayout) {
    const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
    const sidebar = partFixtures.sidebar, main = partFixtures.main;
    sidebar.getBoundingClientRect = () => rect(0, 0, 300, 800);
    main.getBoundingClientRect = () => rect(300, 0, 700, 800);
    const composerPicker = overlayLayout === "composer";
    const host = composerPicker ? makeDomNode("picker-host", main) : sidebar;
    if (composerPicker) { host.getBoundingClientRect = main.getBoundingClientRect; partFixtures.composer.parentElement = host; }
    const underlay = partFixtures.menuUnderlay = makeDomNode("menu-underlay", host);
    partFixtures.underlayScroll = 0;
    underlay.getBoundingClientRect = composerPicker
      ? () => rect(300, -200 - partFixtures.underlayScroll, 700, 1200) : sidebar.getBoundingClientRect;
    underlay.style.setProperty("mask-repeat", "repeat-x");
    partFixtures.menuOpen = true;
    for (let i = 0; i < 2; i++) {
      const popup = makeDomNode(`popup-${i}`, composerPicker ? partFixtures.composer : overlayLayout === "inline" ? sidebar : body);
      popup.getBoundingClientRect = () => rect((composerPicker ? 340 : 40) + i * 50, 550 + i * 20, 200, 180);
      popup.checkVisibility = () => partFixtures.menuOpen;
      if (overlayKind === "question") register(fixture.questionSelector, popup);
      else if (overlayKind === "picker") register(fixture.pickerSelector, popup);
      else if (overlayKind === "popover") register('[popover]:popover-open', popup);
      else if (overlayKind === "owned") {
        const id = `owned-picker-${i}`;
        nodes.set(id, popup);
        const owner = makeDomNode(`picker-owner-${i}`, partFixtures.composer,
          new Map([["role", "combobox"], ["aria-expanded", "true"], ["aria-controls", id]]));
        register('[aria-expanded="true"][aria-controls], [aria-expanded="true"][aria-owns], [role="combobox"][aria-controls]', owner);
      } else register(`[role="${overlayKind}"]`, popup);
      (partFixtures.menus ||= []).push(popup);
    }
  }
  if (workComposer) {
    const mainSelector = 'main:is(.main-surface, [data-app-shell-main-surface], [class*="_MainContentSurface_"])';
    const inactiveMain = makeDomNode("inactive-main", body);
    selectorNodes.set(mainSelector, [inactiveMain, partFixtures.main]);
    const host = makeDomNode("work-composer-host", partFixtures.main);
    partFixtures.composer.parentElement = host;
    const backdrop = partFixtures.workBackdrop = makeDomNode("work-backdrop", host);
    backdrop.paint = { pointerEvents: "none", position: "absolute" };
    // The same neutral bg-surface token used by the actual Work bottom plate.
    const neutral = ':is(div, section, aside, main, nav, header, footer, form):is(' +
      ["bg-surface", "electron:bg-surface", "bg-surface-primary", "bg-surface-secondary", "bg-surface-tertiary", "bg-surface-elevated", "bg-surface-elevated-primary", "bg-surface-elevated-secondary", "bg-token-main-surface-primary", "bg-token-sidebar-surface-primary", "bg-token-dropdown-background"].map(n => `[class~="${n}"]`).join(',') + ')';
    register(neutral, backdrop);
    const shell = partFixtures.outerMain = makeDomNode("structural-main", body);
    shell.tagName = "MAIN";
    register(neutral, shell);
  }
  const makeStyleNode = () => {
    const node = {
      id: "",
      textContent: "",
      parentElement: null,
      dataset: {},
      remove() { if (node.id) nodes.delete(node.id); node.parentElement = null; },
    };
    return node;
  };
  const makeVideoNode = () => {
    const videoListeners = new Map();
    let source = "";
    return {
      id: "",
      tagName: "VIDEO",
      parentElement: null,
      muted: false,
      defaultMuted: false,
      loop: false,
      autoplay: false,
      playsInline: false,
      preload: "",
      paused: true,
      currentTime: 0,
      readyState: 0,
      videoWidth: 0,
      videoHeight: 0,
      hidden: false,
      error: null,
      dataset: {},
      get src() { return source; },
      set src(value) { videoSourceWrites += 1; source = String(value); },
      setAttribute(name, value) { this[name] = String(value); },
      removeAttribute(name) { this[name] = ""; },
      addEventListener(type, callback) { videoListeners.set(type, callback); },
      removeEventListener(type) { videoListeners.delete(type); },
      dispatch(type) { videoListeners.get(type)?.(); },
      play() {
        videoPlayCalls += 1;
        if (deferFirstVideoPlay && videoPlayCalls === 1) {
          return new Promise((resolve, reject) => { deferredVideoReject = reject; });
        }
        if (videoPlayReject) return Promise.reject(new Error("Autoplay rejected"));
        this.paused = false;
        return Promise.resolve();
      },
      pause() { videoPauseCalls += 1; this.paused = true; },
      load() { videoLoadCalls += 1; },
      remove() { if (this.id) nodes.delete(this.id); this.parentElement = null; },
    };
  };
  const makeFileInputNode = () => ({
    id: "",
    tagName: "INPUT",
    parentElement: null,
    type: "",
    accept: "",
    hidden: false,
    files: [],
    setAttribute(name, value) { this[name] = String(value); },
    remove() { if (this.id) nodes.delete(this.id); this.parentElement = null; },
  });
  const document = {
    documentElement: root,
    head: root,
    body,
    adoptedStyleSheets: adopted ? [] : undefined,
    hidden: false,
    createElement(tag) {
      if (tag === "style") return makeStyleNode();
      if (tag === "video") return makeVideoNode();
      if (tag === "input") return makeFileInputNode();
      if (tag === "canvas" && cachedFrost) return {
        width: 0, height: 0,
        getContext(type, options) {
          canvasOperations.push(["context", type, options]);
          return { filter: "none", fillStyle: "#000000",
            fillRect() { canvasOperations.push(["fill", this.fillStyle]); },
            drawImage(source, ...rect) { canvasOperations.push(["draw", source, rect, this.filter]); } };
        },
        toDataURL(type) {
          if (frostEncodeFail) throw new Error("Canvas encode failed");
          canvasOperations.push(["encode", type]); return "data:image/jpeg;base64,RlJPU1Q=";
        },
      };
      return { tagName: tag };
    },
    addEventListener(type, callback) { listeners.set(`document:${type}`, callback); },
    removeEventListener(type) { listeners.delete(`document:${type}`); },
    getElementById(id) { return nodes.get(id) || null; },
    querySelector(selector) {
      if (settingsPanel && selector === '[data-settings-panel-slug="general-settings"]') {
        return makeDomNode("settings:general-settings", body);
      }
      if (settings && (selector.includes("appearance-theme") || selector.includes("theme-preview"))) {
        return makeDomNode(`settings:${selector}`, body);
      }
      return (selectorNodes.get(selector) || [])[0] || null;
    },
    querySelectorAll(selector) {
      queryCounts.set(selector, (queryCounts.get(selector) || 0) + 1);
      if (selector === "[data-ds-part]") {
        return [...domNodes].filter((node) => node.getAttribute?.("data-ds-part") !== null);
      }
      return [...(selectorNodes.get(selector) || [])];
    },
  };
  const navigation = {
    addEventListener(type, callback) { listeners.set(`navigation:${type}`, callback); },
    removeEventListener(type) { listeners.delete(`navigation:${type}`); },
  };
  class MockMutationObserver {
    constructor(callback) { this.callback = callback; this.options = null; this.observations = []; observers.push(this); }
    observe(target, options) { this.target = target; this.options = options; this.observations.push({ target, options }); }
    disconnect() { this.disconnected = true; }
  }
  class MockSheet {
    replaceSync(text) { this.text = text; }
  }
  const window = {
    navigation,
    matchMedia(query) {
      const key = query.includes("reduced-motion") ? "motion" : "media";
      return {
        matches: key === "motion" ? false : nativeAppearance === "dark",
        addEventListener(type, callback) { listeners.set(`${key}:${type}`, callback); },
        removeEventListener(type) { listeners.delete(`${key}:${type}`); },
      };
    },
    addEventListener(type, callback) { listeners.set(`window:${type}`, callback); },
    removeEventListener(type) { listeners.delete(`window:${type}`); },
  };
  const context = {
    window,
    document,
    location: {
      protocol: "app:",
      pathname,
      search: initialRoute ? `?initialRoute=${encodeURIComponent(initialRoute)}` : "",
    },
    MutationObserver: MockMutationObserver,
    CSSStyleSheet: adopted ? MockSheet : undefined,
    Blob,
    Uint8Array,
    atob,
    URL: {
      createObjectURL() { nextBlob += 1; return `blob:fixture-${nextBlob}`; },
      revokeObjectURL(value) { revoked.push(value); },
    },
    URLSearchParams,
    performance: { now: () => 1 },
    setTimeout(callback, delay) { const id = ++nextId; timers.set(id, { callback, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(callback, delay) { const id = ++nextId; intervals.set(id, { callback, delay }); return id; },
    clearInterval(id) { intervals.delete(id); },
    console,
  };
  if (cachedFrost) {
    window.innerWidth = 1000; window.innerHeight = 800;
    context.getComputedStyle = node => node === root ? {
      getPropertyValue(name) { return name === "--ds-panel-rgb" ? "25 28 34" : "light-dark(rgb(21 22 23 / .85), rgb(13 14 15 / .85))"; },
    } : { maskImage: "none", objectPosition: "50% 50%", pointerEvents: "auto", position: "relative", ...node.paint };
  }
  if (idleScheduling) {
    window.requestIdleCallback = (callback, options) => {
      const id = ++nextId;
      idleCallbacks.set(id, { callback, options });
      return id;
    };
    window.cancelIdleCallback = id => idleCallbacks.delete(id);
  }
  if (transcriptLayout) context.ResizeObserver = class {
    constructor(callback) { partFixtures.clipResize = callback; partFixtures.clipObserved = []; }
    observe(node) { partFixtures.clipObserved.push(node); }
    disconnect() { partFixtures.clipDisconnected = true; }
  };
  if (overlayLayout) context.ResizeObserver = class {
    constructor(callback) { partFixtures.overlayResize = callback; }
    observe() {}
    disconnect() { partFixtures.overlayDisconnected = true; }
  };
  const payloadFor = (theme = {}, cssText = ".fixture { color: red; }",
    artDataUrl = "data:image/png;base64,AA==") => {
    const template = fixture.template;
    return template
      .replace("__DREAM_SKIN_CSS_JSON__", JSON.stringify(cssText))
      .replace("__DREAM_SKIN_ART_JSON__", JSON.stringify(artDataUrl))
      .replace("__DREAM_SKIN_THEME_JSON__", JSON.stringify({ id: "fixture", appearance: "auto", ...theme }))
      .replace("__DREAM_SKIN_VERSION_JSON__", JSON.stringify("test"))
      .replace("__DREAM_SKIN_STYLE_REVISION_JSON__", JSON.stringify("css-rev"))
      .replace("__DREAM_SKIN_PAYLOAD_REVISION_JSON__", JSON.stringify("payload-rev"));
  };
  const flushTimers = (maximumDelay = Infinity) => {
    for (const [id, timer] of [...timers]) {
      if (timer.delay <= maximumDelay) { timers.delete(id); timer.callback(); }
    }
  };
  const addDynamicMessage = () => {
    const messageSelector = [...selectorNodes.keys()].find((selector) =>
      selector.includes("data-message-author-role"),
    ) || '[data-message-author-role]';
    const node = makeDomNode(`message-${(selectorNodes.get(messageSelector) || []).length + 1}`, partFixtures.thread || body);
    register(messageSelector, node);
    return node;
  };
  return {
    addDynamicMessage, attrs, context, document, domNodes, flushTimers, intervals, listeners,
    nodes, observers, partFixtures, payloadFor, revoked, root, rootClasses, rootStyle,
    get videoCalls() { return { play: videoPlayCalls, pause: videoPauseCalls, load: videoLoadCalls, source: videoSourceWrites }; },
    rejectDeferredVideo(error = new Error("Deferred playback rejected")) {
      deferredVideoReject?.(error);
      deferredVideoReject = null;
    },
    selectorNodes, queryCounts, timers, idleCallbacks, canvasOperations, window,
  };
}

function unscopedCssRules(css) {
  const rules = [];
  let start = 0;
  let quote = null;
  let index = 0;
  while (index < css.length) {
    if (!quote && css.startsWith("/*", index)) {
      const end = css.indexOf("*/", index + 2);
      index = end < 0 ? css.length : end + 2;
      continue;
    }
    const character = css[index];
    if (quote) {
      if (character === "\\") index += 2;
      else { if (character === quote) quote = null; index += 1; }
      continue;
    }
    if (character === "\"" || character === "'") { quote = character; index += 1; continue; }
    if (character === "{") {
      const prelude = css.slice(start, index).trim();
      if (prelude && !prelude.startsWith("@") &&
        !prelude.includes('html[data-dream-skin="active"]') &&
        !prelude.includes(':root[data-dream-skin="active"]')) {
        rules.push(prelude);
      }
      start = index + 1;
    } else if (character === "}") {
      start = index + 1;
    }
    index += 1;
  }
  return rules;
}

export async function runRendererRuntimeTest(assetRoot) {
  const template = await fs.readFile(path.join(assetRoot, "renderer-inject.js"), "utf8");
  const css = await fs.readFile(path.join(assetRoot, "dream-skin.css"), "utf8");
  fixture.template = template;
  fixture.contract = JSON.parse(await fs.readFile(path.join(assetRoot, "selectors.json"), "utf8"));
  fixture.pickerSelector = fixture.contract.selectors.find(entry => entry.key === "overlay-picker").selector;
  fixture.questionSelector = fixture.contract.selectors.find(entry => entry.key === "overlay-question").selector;
  assert.match(css, /@layer dreamskin-accessibility\s*\{\s*html\[data-dream-skin="active"\]\[data-dream-media="video"\][\s\S]{0,140}transition-property:\s*opacity,\s*transform\s*!important;/,
    "Video controls must avoid color/shadow repaint transitions while keeping native movement and opacity transitions.");

  assert.match(template, /adoptedStyleSheets/);
  assert.match(template, /CSSStyleSheet/);
  assert.match(template, /window\.navigation/);
  assert.match(template, /electron-dark/);
  assert.doesNotMatch(template, /electron-opaque|home-suggestion-list-item/,
    "Runtime payload must not carry retired selector documentation/fossils.");
  assert.doesNotMatch(template, /classList\.(add|remove|toggle)/);
  const withoutOverlapFeatures = template.slice(0, template.indexOf("  const refreshTranscriptClips =")) +
    template.slice(template.indexOf("  const composerDecorationNodes ="));
  assert.doesNotMatch(withoutOverlapFeatures, /getBoundingClientRect|ResizeObserver/,
    "Only transcript and floating overlap features may measure geometry; normal skin adaptation stays independent of layout.");
  assert.match(template, /childList:\s*true/);
  assert.match(template, /subtree:\s*true/);
  // The new contract intentionally keeps the `data-dream-*` attribute names
  // and `--dream-*` custom properties.  Only the retired DOM marker classes
  // and the measured fossil selector must be absent from the canonical CSS.
  assert.doesNotMatch(css, /(?:^|[.#\s])(?:codex-dream-skin|dream-skin-home|dream-home|dream-task)(?:[\s.#:{>]|$)|home-suggestion-list-item/);
  assert.match(css, /html\[data-dream-skin="active"\]/);
  const sidebar = "(?:__DREAM_SELECTOR_LEFT_PANEL__|aside\\.app-shell-left-panel)";
  const noInlineColor = "svg:not\\(\\[style\\^=[\"']color:[\"']\\]\\):not\\(\\[style\\*=[\"'];color:[\"']\\]\\):not\\(\\[style\\*=[\"']; color:[\"']\\]\\)";
  assert.match(
    css,
    new RegExp(`${sidebar} ${noInlineColor}\\s*\\{\\s*color:\\s*rgb\\(var\\(--ds-muted-rgb\\) / \\.96\\) !important;`),
    "Sidebar base icon tint must exempt only an inline color declaration.",
  );
  assert.match(
    css,
    new RegExp(`${sidebar} button:hover ${noInlineColor},\\s*[\\s\\S]{0,160}${sidebar} a:hover ${noInlineColor}\\s*\\{\\s*color:\\s*var\\(--ds-accent\\) !important;`),
    "Sidebar hover tint must exempt only an inline color declaration.",
  );
  assert.match(
    css,
    new RegExp(`${sidebar} \\[aria-current=\\\"page\\\"\\] ${noInlineColor}\\s*\\{\\s*color:\\s*var\\(--ds-accent\\) !important;`),
    "Sidebar current-page tint must exempt only an inline color declaration.",
  );
  assert.doesNotMatch(
    css,
    /(?:__DREAM_SELECTOR_LEFT_PANEL__|aside\.app-shell-left-panel) svg\s*\{\s*color:\s*rgb\(var\(--ds-muted-rgb\) \/ \.96\) !important;/,
    "Sidebar base tint must not override every SVG.",
  );
  assert.doesNotMatch(
    css,
    /(?:__DREAM_SELECTOR_LEFT_PANEL__|aside\.app-shell-left-panel) button:hover svg\s*,\s*[\s\S]{0,160}(?:__DREAM_SELECTOR_LEFT_PANEL__|aside\.app-shell-left-panel) a:hover svg\s*\{\s*color:\s*var\(--ds-accent\) !important;/,
    "Sidebar hover tint must not override every SVG.",
  );
  assert.doesNotMatch(
    css,
    /(?:__DREAM_SELECTOR_LEFT_PANEL__|aside\.app-shell-left-panel) \[aria-current="page"\] svg\s*\{\s*color:\s*var\(--ds-accent\) !important;/,
    "Sidebar current-page tint must not override every SVG.",
  );
  // Home gating must stay single-level: CSS forbids :has() inside :has(),
  // and Chromium drops any rule that nests it (the v1.3.1 regression).  The
  // canonical CSS therefore gates on the :has()-free home-route-css alias.
  assert.match(css, /main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*=\"_MainContentSurface_\"\]\):has\(\[role="main"\]\)/);
  assert.match(css, /main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*=\"_MainContentSurface_\"\]\):not\(:has\(\[role="main"\]\)\)/);
  assert.match(css, /header:is\(\.app-header-tint, \[data-app-shell-header-edge-scroll\], \[class\*=\"_Header_\"\]\)/);
  assert.match(css, /:is\(\.app-shell-main-content-top-fade, \[class\*=\"_MainContentTopFade_\"\], \[data-app-shell-main-content-top-fade\]:empty\)/);
  assert.doesNotMatch(
    css,
    /[^{}]*main-content-top-fade[^{}]*\{[^}]*display:\s*none/,
    "Fade cleanup must not hide the chat subtree when native markers move.",
  );
  assert.doesNotMatch(css, /:has\([^()]*:has\(/);
  assert.doesNotMatch(
    css,
    /content:\s*var\(--dream-skin-(?:brand-subtitle|status|quote)/,
    "Core CSS must not inject fixed branding or status labels over native content.",
  );
  assert.match(
    css,
    /(?:__DREAM_SELECTOR_SHELL_MAIN__|main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*="_MainContentSurface_"\]\)) > (?:__DREAM_SELECTOR_HEADER_TINT__|header:is\(\.app-header-tint, \[data-app-shell-header-edge-scroll\], \[class\*="_Header_"\]\))\s*\{[^}]*background:\s*transparent\s*!important;[^}]*backdrop-filter:\s*none\s*!important;/,
    "The task-page header must not add an opaque layer over the artwork.",
  );
  assert.match(
    css,
    /:is\(\[class~="group\/application-menu-top-bar"\], \[class\*="_ApplicationMenuTopBar_"\]\)[\s\S]{0,180}background:\s*transparent\s*!important;[\s\S]{0,160}backdrop-filter:\s*none\s*!important;/,
    "The Windows application menu bar must share the transparent artwork surface.",
  );
  assert.match(css, /--ds-task-full-veil/);
  assert.match(css, /data-dream-task-mode="full"/);
  assert.match(css, /background-image:\s*var\(--ds-task-full-veil\),\s*var\(--dream-skin-art\)/);
  assert.match(
    css,
    /(?:__DREAM_SELECTOR_COMPOSER_CHROME__|:is\(\.composer-surface-chrome,[^)]*\)|\.composer-surface-chrome)\s*\{[^}]*background:\s*var\(--ds-composer-background\)/,
    "The composer must use its independent background",
  );
  assert.match(
    css,
    /data-composer-utility-bar-variant="home"\][\s\S]{0,180}> \[class\*="_ComposerLayoutBody_"\][\s\S]{0,220}background:\s*transparent\s*!important;[\s\S]{0,180}backdrop-filter:\s*none\s*!important;/,
    "The Home-only native Composer body must stay transparent behind the public root.",
  );
  assert.match(
    css,
    /data-composer-placement="thread"\][\s\S]{0,260}> \[class\*="_ComposerLayoutBody_"\][\s\S]{0,220}background:\s*transparent\s*!important;[\s\S]{0,180}backdrop-filter:\s*none\s*!important;/,
    "The thread Composer body must stay transparent behind the public ComposerLayoutRoot.",
  );
  assert.match(
    css,
    /(?:__DREAM_SELECTOR_HOME_UTILITY__|:is\(\[class\*="_homeUtilityBar_"\], \[class\*="_ComposerHomeUtilityBar_"\]\))[\s\S]{0,100}position:\s*relative;[\s\S]{0,60}z-index:\s*3;/,
    "The Home project utility must remain above the composer surface.",
  );
  assert.match(
    css,
    /\[class~="h-full"\]\[class~="bg-gradient-to-t"\]\[class~="from-surface"\]\[class~="via-surface"\]/,
    "The current 148px sticky composer fade must be removed by its full utility signature.",
  );
  assert.match(
    css,
    /\[class~="h-7"\]\[class~="bg-gradient-to-t"\]\[class~="from-surface"\]\[class~="to-transparent"\]/,
    "The current 28px composer-top fade must be removed by its full utility signature.",
  );
  assert.match(
    css,
    /\[data-markdown-table="true"\][\s\S]{0,220}margin-inline:\s*0\s*!important/,
    "Markdown wide tables must remain aligned with the themed message body.",
  );
  assert.match(
    css,
    /\[data-response-annotation-conversation\]\[data-response-annotation-target\][\s\S]{0,520}background:\s*rgb\(var\(--ds-panel-rgb\) \/ var\(--ds-bubble-opacity, 0\)\)\s*!important;[\s\S]{0,200}backdrop-filter:\s*none\s*!important;/,
    "Assistant message bubbles must use the saved bubble opacity without frosted blur.",
  );
  assert.match(
    css,
    /\[data-local-conversation-final-assistant\][\s\S]{0,160}\[data-response-annotation-conversation\]\[data-response-annotation-target\][\s\S]{0,300}background:\s*rgb\(var\(--ds-panel-rgb\) \/ var\(--ds-bubble-opacity, 0\)\)\s*!important/,
    "Final assistant messages must retain the selected bubble opacity.",
  );
  assert.match(
    css,
    /\[data-user-message-bubble="true"\][\s\S]{0,380}background:\s*rgb\(var\(--ds-panel-rgb\) \/ var\(--ds-bubble-opacity, 0\)\)\s*!important/,
    "User message bubbles must use the same saved opacity as assistant messages.",
  );
  assert.match(
    css,
    /\[data-local-conversation-item-target-ids\][\s\S]{0,700}background:\s*transparent\s*!important;[\s\S]{0,180}backdrop-filter:\s*none\s*!important;/,
    "Expanded command details must not create an opaque card between transparent messages.",
  );
  assert.match(
    css,
    /button\[class~="bg-primary-solid"\][\s\S]{0,520}color:\s*var\(--ds-on-accent\)\s*!important/,
    "Current composer actions must retain computed accent foreground contrast.",
  );
  assert.match(
    css,
    /(?:__DREAM_SELECTOR_SHELL_MAIN__|main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*="_MainContentSurface_"\]\))[\s\S]{0,180}\[data-vscode-context\]\[tabindex="0"\]:focus-visible[\s\S]{0,120}outline:\s*none\s*!important;/,
    "The non-interactive Codex route wrapper must not draw a window-sized focus outline.",
  );
  assert.match(
    css,
    /:not\(:has\(main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*=\"_MainContentSurface_\"\]\)\)\)[\s\S]{0,120}\[data-ds-part="sidebar"\]/,
    "Core CSS must style the validated generic sidebar when the exact shell selector is absent.",
  );
  assert.match(
    css,
    /:not\(:has\(main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*=\"_MainContentSurface_\"\]\)\)\)[\s\S]{0,180}\[data-ds-part="main"\]/,
    "Core CSS must paint a validated generic main surface.",
  );
  assert.match(
    css,
    /:not\(:has\(main:is\(\.main-surface, \[data-app-shell-main-surface\], \[class\*=\"_MainContentSurface_\"\]\)\)\)[\s\S]{0,120}\[data-ds-part="composer"\]/,
    "Core CSS must style the validated generic composer.",
  );
  // Every home/project selector must stay behind the root skin gate.  A
  // marker-class-to-:has() conversion must never leave native layout rules
  // active after pause/restore.
  const unscoped = unscopedCssRules(css).join("\n");
  assert.doesNotMatch(unscoped, /\[role="main"\]:has\(\[data-testid="home-icon"\]\)/);
  assert.doesNotMatch(unscoped, /\.group\\\/project-selector/);

  const home = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(home.payloadFor({ art: { safeArea: "left", taskMode: "banner", bubbleOpacity: 0.42 } }), home.context);
  const state = home.window.__CODEX_DREAM_SKIN_STATE__;
  assert.equal(home.attrs.get("data-dream-skin"), "active");
  assert.equal(home.attrs.get("data-dream-shell"), "dark");
  assert.equal(home.attrs.get("data-ds-part"), "root");
  assert.equal(state.styleMode, "adopted");
  assert.equal(home.document.adoptedStyleSheets.length, 1);
  assert.equal(state.scope.baseState, "home");
  assert.equal(state.scope.level, "L1");
  assert.equal(home.rootStyle.values.get("--dream-skin-brand-subtitle"), '"CODEX DREAM SKIN"');
  assert.equal(home.rootStyle.values.get("--dream-skin-status"), '"DREAM SKIN ONLINE"');
  assert.equal(home.rootStyle.values.get("--ds-theme-surface-radius"), "12px");
  assert.equal(home.rootStyle.values.get("--ds-theme-surface-opacity"), "1");
  assert.equal(home.rootStyle.values.get("--ds-theme-surface-blur"), "0px");
  assert.equal(home.rootStyle.values.get("--ds-bubble-opacity"), "0.42");
  const publicDefaults = {
    "--ds-theme-font-family": "system",
    "--ds-theme-font-scale": "1",
    "--ds-theme-surface-border-alpha": "0.14",
    "--ds-theme-surface-shadow": "soft",
    "--ds-theme-image-zoom": "1",
    "--ds-theme-image-dim": "0",
    "--ds-theme-image-task-intensity": "0.35",
    "--ds-theme-density-scale": "standard",
    "--ds-theme-motion-level": "standard",
  };
  for (const [variable, expected] of Object.entries(publicDefaults)) {
    assert.equal(home.rootStyle.values.get(variable), expected);
  }
  assert.equal(home.rootStyle.values.get("--ds-theme-image-focus-x"), "0.72");
  assert.equal(home.rootStyle.values.get("--ds-theme-image-focus-y"), "0.5");
  const framed = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(framed.payloadFor({ art: {
    positionX: 0.35, positionY: -0.2, zoom: 1.6, positionMode: "free", framingEnabled: true,
  } }), framed.context);
  assert.equal(framed.attrs.get("data-dream-art-framing"), "true");
  assert.equal(framed.attrs.get("data-dream-art-position-mode"), "free");
  assert.equal(framed.rootStyle.values.get("--dream-art-position-x"), "0.35");
  assert.equal(framed.rootStyle.values.get("--dream-art-position-y"), "-0.2");
  assert.equal(framed.rootStyle.values.get("--dream-art-zoom"), "1.6");
  assert.equal(framed.rootStyle.values.get("--dream-art-framing-position"), "85.00% 30.00%");
  assert.equal(framed.rootStyle.values.get("--dream-art-background-size"), "160.00% auto");
  assert.equal(state.metrics.routePasses, 1);
  assert.equal(state.metrics.partPasses, 1);
  assert.equal(state.metrics.layoutReads, 0, "Runtime must not perform layout reads");
  for (const key of ["composer-chrome", "composer-toolbar", "overlay-picker", "overlay-question", "shell-main"]) {
    const selector = fixture.contract.selectors.find(entry => entry.key === key)?.selector;
    assert.equal(home.queryCounts.get(selector), 1,
      `${key} must be queried once in a shared adaptation snapshot, including fallback and scope checks.`);
  }
  const indexedSurfaces = makeFixture();
  const indexedLookups = [];
  const indexedComposer = indexedSurfaces.partFixtures.composer;
  indexedComposer.tagName = "DIV";
  const excludedButton = { tagName: "BUTTON", setAttribute() { throw new Error("Buttons are not neutral panel surfaces"); } };
  indexedSurfaces.document.getElementsByClassName = name => {
    indexedLookups.push(name);
    return name === "bg-surface" ? [indexedComposer, excludedButton] : [];
  };
  vm.runInNewContext(indexedSurfaces.payloadFor(), indexedSurfaces.context);
  assert.ok(indexedLookups.includes("electron:bg-surface"), "Exact class tokens must support the Electron prefix.");
  assert.equal(indexedComposer.getAttribute("data-ds-surface"), "panel");
  assert.equal(home.rootClasses.writes.length, 0, "Runtime must not write classes");
  const partObserver = home.observers.find((observer) => observer.options?.childList);
  const rootObserver = home.observers.find((observer) => observer.options?.attributes);
  assert.ok(partObserver?.options?.subtree, "Dynamic parts require one subtree child-list observer");
  assert.ok(rootObserver && !rootObserver.options?.childList && !rootObserver.options?.subtree);
  const expectedParts = {
    sidebar: "sidebar",
    main: "main",
    header: "header",
    home: "home",
    homeHero: "home-hero",
    projectList: "project-list",
    thread: "thread",
    legacyMessage: "message",
    composer: "composer",
    composerToolbar: "composer-toolbar",
  };
  for (const [fixtureKey, part] of Object.entries(expectedParts)) {
    assert.equal(home.partFixtures[fixtureKey].getAttribute("data-ds-part"), part,
      `${part} must be exposed through the public Safe CSS bridge`);
  }

  const composerBridgeCss = `@layer dreamskin-community {
    [data-ds-part="composer"] {
      --ds-community-composer-border-color: rgba(255, 255, 255, 0.28) !important;
      --ds-community-composer-border-width: 1px !important;
      --ds-community-composer-border-style: solid !important;
    }
  }`;
  const bridgedComposer = makeFixture({ nativeAppearance: "dark" });
  bridgedComposer.partFixtures.composer.style.setProperty("border-color", "red");
  bridgedComposer.partFixtures.composer.style.setProperty("border-width", "2px", "important");
  bridgedComposer.partFixtures.composer.style.setProperty("border-style", "dashed");
  vm.runInNewContext(bridgedComposer.payloadFor({}, composerBridgeCss), bridgedComposer.context);
  for (const property of ["border-color", "border-width", "border-style"]) {
    assert.equal(
      bridgedComposer.partFixtures.composer.style.getPropertyValue(property),
      `var(--ds-community-composer-${property})`,
      `${property} must be bridged to the validated community cascade`,
    );
    assert.equal(bridgedComposer.partFixtures.composer.style.getPropertyPriority(property), "important");
  }
  assert.equal(bridgedComposer.window.__CODEX_DREAM_SKIN_STATE__.cleanup(), true);
  assert.equal(bridgedComposer.partFixtures.composer.style.getPropertyValue("border-color"), "red");
  assert.equal(bridgedComposer.partFixtures.composer.style.getPropertyPriority("border-width"), "important");

  const petOverlay = makeFixture({ nativeAppearance: "dark", initialRoute: "/avatar-overlay" });
  vm.runInNewContext(petOverlay.payloadFor(), petOverlay.context);
  assert.equal(petOverlay.window.__CODEX_DREAM_SKIN_STATE__, undefined,
    "The avatar overlay must reject Dream Skin before installing renderer state.");
  assert.equal(petOverlay.window.__CODEX_DREAM_SKIN_DISABLED__, true);
  assert.equal(petOverlay.document.adoptedStyleSheets.length, 0);
  assert.equal(petOverlay.attrs.get("data-dream-skin"), undefined);

  const petComposition = makeFixture({
    nativeAppearance: "dark", pathname: "/avatar-overlay-composition-surface.html",
  });
  vm.runInNewContext(petComposition.payloadFor(), petComposition.context);
  assert.equal(petComposition.window.__CODEX_DREAM_SKIN_STATE__, undefined,
    "Pet composition surfaces must remain transparent and unthemed.");
  assert.equal(petComposition.document.adoptedStyleSheets.length, 0);

  const navigatedPet = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(navigatedPet.payloadFor(), navigatedPet.context);
  navigatedPet.context.location.pathname = "/avatar-overlay-composition-surface.html";
  vm.runInNewContext(navigatedPet.payloadFor(), navigatedPet.context);
  assert.equal(navigatedPet.window.__CODEX_DREAM_SKIN_STATE__, undefined,
    "Reapplying on a Pet route must clean an older renderer injection.");
  assert.equal(navigatedPet.document.adoptedStyleSheets.length, 0);
  assert.equal(navigatedPet.attrs.get("data-dream-skin"), undefined);
  assert.equal(navigatedPet.revoked.length, 1,
    "Pet cleanup must revoke the previous wallpaper blob URL.");
  const dynamicMessage = home.addDynamicMessage();
  partObserver.callback([{ type: "childList" }]);
  home.flushTimers(80);
  assert.equal(dynamicMessage.getAttribute("data-ds-part"), "message");
  assert.equal(state.metrics.routePasses, 2,
    "DOM mutations must refresh SPA route scope alongside public parts");
  assert.equal(home.queryCounts.get(fixture.pickerSelector), 2,
    "A later mutation must take a fresh selector snapshot instead of reusing cached route or popup nodes.");

  const contentFiltering = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(contentFiltering.payloadFor(), contentFiltering.context);
  const contentState = contentFiltering.window.__CODEX_DREAM_SKIN_STATE__;
  const contentObserver = contentFiltering.observers.find(observer => observer.options?.childList);
  const contentOwner = { nodeType: 1, closest() { return this; } };
  const contentChild = { nodeType: 1, closest() { return contentOwner; } };
  for (let i = 0; i < 50; i += 1) {
    contentObserver.callback([{ type: "childList", target: contentChild,
      addedNodes: [{ nodeType: 3 }], removedNodes: [] }]);
    contentFiltering.flushTimers(80);
  }
  assert.equal(contentState.metrics.partPasses, 1,
    "Streaming or editor changes inside an existing content part must not rescan the shell.");
  assert.equal(contentState.metrics.contentBatchesSkipped, 50);
  contentObserver.callback([{ type: "attributes", target: contentOwner }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 2,
    "Changes to the content boundary must still refresh semantic parts.");
  contentObserver.callback([
    { type: "characterData", target: contentChild },
    { type: "childList", target: { nodeType: 1, closest() { return null; } } },
  ]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 3,
    "A mixed batch containing shell changes must not be skipped.");
  contentObserver.callback([{ type: "childList", target: contentChild,
    addedNodes: [{ nodeType: 1 }], removedNodes: [] }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 4,
    "New elements inside content must still bind code and tool-panel surfaces.");
  const thinkingLabel = { nodeType: 1, tagName: "SPAN", closest() { return null; },
    getAttribute() { return "relative _cadencedShimmer_fixture _cadencedShimmerActive_fixture"; } };
  contentObserver.callback([{ type: "attributes", attributeName: "class", target: thinkingLabel,
    oldValue: "relative _cadencedShimmer_fixture" }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 4,
    "A thinking shimmer's cosmetic active flag must not rescan the shell.");
  assert.equal(contentState.metrics.cosmeticBatchesSkipped, 1);
  contentObserver.callback([{ type: "attributes", attributeName: "class", target: thinkingLabel,
    oldValue: "absolute _cadencedShimmer_fixture" }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 5,
    "An accompanying layout class change must still refresh semantic parts.");
  const modernThinkingLabel = { nodeType: 1, tagName: "SPAN", closest() { return null; },
    getAttribute() { return "relative cadencedShimmer-uMTG1d cadencedShimmerActive-DpK60y"; } };
  for (let i = 0; i < 20; i++) {
    contentObserver.callback([{ type: "attributes", attributeName: "class", target: modernThinkingLabel,
      oldValue: "relative cadencedShimmer-uMTG1d" }]);
    contentFiltering.flushTimers(80);
  }
  assert.equal(contentState.metrics.partPasses, 5,
    "The observed newer hyphenated shimmer flag must not rescan every part during generation.");
  contentObserver.callback([{ type: "attributes", attributeName: "class", target: modernThinkingLabel,
    oldValue: "absolute cadencedShimmer-uMTG1d" }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 6,
    "A layout change accompanying the modern shimmer must still refresh parts.");
  contentObserver.callback([{ type: "attributes", attributeName: "data-codex-composer-request-navigation", target: contentChild }]);
  contentFiltering.flushTimers(80);
  assert.equal(contentState.metrics.partPasses, 7,
    "A question card appearing inside existing content must not be mistaken for a text-only mutation.");
  let classificationReads = 0;
  const countedContent = { nodeType: 1, closest() { classificationReads++; return contentOwner; } };
  const countedShimmer = { ...modernThinkingLabel, closest() { classificationReads++; return null; } };
  contentObserver.callback([
    { type: "characterData", target: countedContent },
    { type: "attributes", attributeName: "class", target: countedShimmer, oldValue: "relative cadencedShimmer-uMTG1d" },
  ]);
  contentFiltering.flushTimers(80);
  assert.equal(classificationReads, 2, "Mixed text/shimmer batches must classify each content ancestry once.");
  assert.equal(contentState.metrics.partPasses, 7, "One-pass classification must retain cosmetic-batch skipping.");
  const deferred = makeFixture({ idleScheduling: true });
  vm.runInNewContext(deferred.payloadFor(), deferred.context);
  const deferredState = deferred.window.__CODEX_DREAM_SKIN_STATE__;
  const deferredObserver = deferred.observers.find(o => o.options?.childList);
  deferredObserver.callback([{ type: "childList" }]);
  deferred.flushTimers(80);
  assert.equal(deferredState.metrics.partPasses, 1,
    "Ordinary route discovery must yield to native interaction and paint.");
  assert.equal(deferred.idleCallbacks.size, 1);
  assert.equal([...deferred.idleCallbacks.values()][0].options.timeout, 120,
    "Deferred adaptation must have a bounded fallback, never wait indefinitely.");
  for (let i = 0; i < 20; i++) deferredObserver.callback([{ type: "childList" }]);
  assert.equal(deferred.idleCallbacks.size, 1, "Rapid mutations must share one idle job.");
  deferredObserver.callback([{ type: "attributes", attributeName: "data-codex-composer-request-navigation",
    target: { nodeType: 1, closest() { return null; } } }]);
  deferred.flushTimers(80);
  assert.equal(deferred.idleCallbacks.size, 0);
  assert.equal(deferredState.metrics.partPasses, 2,
    "A new question popup must bypass deferred discovery so its text mask stays prompt.");
  deferred.document.hidden = true;
  deferredObserver.callback([{ type: "childList" }]);
  deferred.flushTimers();
  assert.equal(deferredState.metrics.partPasses, 2, "Hidden pages must not keep scanning and measuring the skin.");
  deferred.document.hidden = false;
  deferred.listeners.get("document:visibilitychange")();
  deferred.flushTimers(0);
  assert.equal(deferredState.metrics.partPasses, 3, "A newly visible page must catch up its pending skin parts.");
  deferredObserver.callback([{ type: "childList" }]);
  deferred.flushTimers(80);
  const idleJob = [...deferred.idleCallbacks][0];
  deferred.idleCallbacks.delete(idleJob[0]); idleJob[1].callback({ didTimeout: true, timeRemaining: () => 0 });
  assert.equal(deferredState.metrics.partPasses, 4, "The idle timeout must still complete pending discovery.");
  deferredObserver.callback([{ type: "childList" }]); deferred.flushTimers(80);
  assert.equal(deferred.idleCallbacks.size, 1);
  deferredState.cleanup();
  assert.equal(deferred.idleCallbacks.size, 0, "Cleanup must cancel pending background work.");

  for (const transcriptLayout of [true, "semantic"]) {
    const clipped = makeFixture({ nativeAppearance: "dark", transcriptLayout });
    vm.runInNewContext(clipped.payloadFor(), clipped.context);
    clipped.flushTimers(16);
    const clipParts = clipped.partFixtures;
    const state = clipped.window.__CODEX_DREAM_SKIN_STATE__;
    assert.equal(clipParts.transcript.style.getPropertyValue("clip-path"),
      "inset(0px -100vw max(0px, calc(100% - 594px)) -100vw)");
    assert.equal(clipParts.composer.style.getPropertyValue("clip-path"), "",
      "Only transcript content may be clipped; the input must remain interactive.");
    assert.deepEqual(clipParts.clipObserved, [clipParts.thread, clipParts.composer],
      "Growing transcript content must not drive the resize observer.");
    const measuredReads = state.metrics.layoutReads;
    const clipWrites = state.metrics.transcriptClipUpdates;
    const observer = clipped.observers.find(item => item.options?.childList);
    for (let i = 0; i < 20; i++) {
      observer.callback([{ type: "childList" }]);
      clipped.flushTimers(80); clipped.flushTimers(16);
    }
    assert.equal(state.metrics.layoutReads, measuredReads,
      "Streaming element updates must not remeasure transcript geometry.");
    assert.equal(state.metrics.transcriptClipUpdates, clipWrites,
      "Streaming growth without scrolling must leave the CSS clip unchanged.");
    clipParts.thread.scrollTop = 250; clipParts.clipScroll(); clipped.flushTimers(16);
    assert.equal(clipParts.transcript.style.getPropertyValue("clip-path"),
      "inset(0px -100vw max(0px, calc(100% - 844px)) -100vw)");
    assert.equal(state.metrics.layoutReads, measuredReads,
      "Scrolling must reuse cached geometry rather than force layout on every frame.");
    clipParts.inputTop = 600; clipParts.clipResize(); clipped.flushTimers(16);
    assert.equal(clipParts.transcript.style.getPropertyValue("clip-path"),
      "inset(0px -100vw max(0px, calc(100% - 744px)) -100vw)");
    state.cleanup();
    assert.equal(clipParts.transcript.style.getPropertyValue("clip-path"), "inset(1px)");
    assert.equal(clipParts.clipHandlers.size, 0);
    assert.equal(clipParts.clipDisconnected, true);
  }

  for (const [overlayLayout, overlayKind] of [["portal", "menu"], ["inline", "menu"],
    ["portal", "dialog"], ["portal", "popover"], ["composer", "picker"], ["composer", "owned"],
    ["portal", "question"], ["composer", "question"]]) {
    const floating = makeFixture({ overlayLayout, overlayKind });
    vm.runInNewContext(floating.payloadFor(), floating.context);
    floating.flushTimers(16);
    const parts = floating.partFixtures, state = floating.window.__CODEX_DREAM_SKIN_STATE__;
    assert.equal(parts.menuUnderlay.getAttribute("data-ds-underlay-mask"), "true");
    assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-composite"), "subtract, add, add",
      "Overlapping holes must be added together before subtracting them from the underlay.");
    assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-size"), "calc(100% + 200vw) calc(100% + 200vh), 200px 180px, 200px 180px");
    assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-clip"), "no-clip",
      "Popup masking must preserve native tables outside the prose border box.");
    assert.equal(parts.sidebar.style.getPropertyValue("mask-image"), "",
      "Keep shell wallpaper/pseudo-element paint outside the mask.");
    for (const popup of parts.menus) assert.equal(popup.style.getPropertyValue("mask-image"), "",
      "Portaled and inline popup controls must never be masked.");
    const reads = state.metrics.layoutReads, passes = state.metrics.floatingMaskPasses;
    const observer = floating.observers.find(item => item.options?.childList);
    for (let i = 0; i < 20; i++) { observer.callback([{ type: "childList" }]); floating.flushTimers(80); floating.flushTimers(16); }
    assert.equal(state.metrics.layoutReads, reads, "Unchanged popups must not remeasure on streaming updates.");
    assert.equal(state.metrics.floatingMaskPasses, passes);
    if (overlayLayout === "composer") {
      assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-position"), "-100vw -100vh, 40px 750px, 90px 770px");
      parts.underlayScroll = 100;
      floating.listeners.get("document:scroll")(); floating.flushTimers(16);
      assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-position"), "-100vw -100vh, 40px 850px, 90px 870px",
        "Inline picker masks must track a scrolling transcript under a stationary composer.");
    }
    if (overlayLayout === "portal") {
      parts.menuOpen = false;
      observer.callback([{ type: "childList" }]); floating.flushTimers(80); floating.flushTimers(16);
      assert.equal(parts.menuUnderlay.getAttribute("data-ds-underlay-mask"), null);
      assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-image"), "");
      assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-repeat"), "repeat-x");
    }
    state.cleanup();
    assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-image"), "");
    assert.equal(parts.menuUnderlay.style.getPropertyValue("mask-repeat"), "repeat-x");
    assert.equal(parts.overlayDisconnected, true);
    assert.equal(floating.listeners.has("document:scroll"), false);
  }

  for (const [overlayLayout, overlayKind] of [["portal", "menu"], ["composer", "picker"], ["composer", "question"]]) {
    const frozen = makeFixture({ overlayLayout, overlayKind, cachedFrost: true });
    const firstPanel = frozen.partFixtures.menus[0];
    firstPanel.style.setProperty("--ds-frost-x", "5px", "important");
    let rootVisibilityChecks = 0;
    for (const node of [frozen.partFixtures.main, frozen.partFixtures.sidebar, frozen.partFixtures.home]) {
      node.checkVisibility = () => { rootVisibilityChecks++; return true; };
    }
    const alignmentOperations = [];
    for (const panel of frozen.partFixtures.menus) {
      const rect = panel.getBoundingClientRect, write = panel.style.setProperty;
      panel.getBoundingClientRect = () => { alignmentOperations.push("read"); return rect(); };
      panel.style.setProperty = (name, ...args) => {
        if (name.startsWith("--ds-frost-")) alignmentOperations.push("write");
        return write(name, ...args);
      };
    }
    vm.runInNewContext(frozen.payloadFor({ opacityUpdateKey: "f".repeat(64) }, undefined, "data:video/mp4;base64,AA=="), frozen.context);
    assert.equal([...frozen.timers.values()].filter(t => t.delay === 16).length, 1,
      "Multiple cached panels must share one alignment frame.");
    frozen.flushTimers(16);
    assert.deepEqual(alignmentOperations.slice(0, 2), ["read", "read"],
      "Both panel bounds must be read before any position variable is written.");
    assert.equal(alignmentOperations.slice(2).includes("read"), false);
    assert.equal(rootVisibilityChecks, 0, "Opaque cached popups must bypass all legacy mask-root visibility checks.");
    const state = frozen.window.__CODEX_DREAM_SKIN_STATE__, video = state.videoLayer;
    assert.equal(frozen.partFixtures.composer.getAttribute("data-ds-frosted"), null,
      "The normal composer must stay transparent and outside cached frosting.");
    for (const panel of frozen.partFixtures.menus) assert.equal(panel.getAttribute("data-ds-frosted"), "true");
    assert.equal(frozen.partFixtures.menuUnderlay.getAttribute("data-ds-underlay-mask"), null,
      "Opaque cached panels must not allocate an underlay mask.");
    assert.equal(firstPanel.style.getPropertyValue("--ds-frost-x"), overlayLayout === "composer" ? "-340px" : "-40px");
    video.readyState = 4; video.videoWidth = 1920; video.videoHeight = 1080;
    video.dispatch("loadeddata"); frozen.flushTimers(0);
    assert.equal(state.frostCache.status, "ready");
    assert.equal(state.frostCache.width, 800); assert.equal(state.frostCache.height, 640);
    assert.equal(state.frostCache.builds, 1);
    assert.ok(frozen.canvasOperations.some(op => op[0] === "context" && op[2].alpha === false), "Texture must be opaque.");
    assert.ok(frozen.canvasOperations.filter(op => op[0] === "draw").every(op => op[1] === video),
      "Only wallpaper media may be captured; never screenshot or draw chat DOM.");
    assert.equal(frozen.canvasOperations.filter(op => ["fill", "draw"].includes(op[0])).at(-1)[0], "draw",
      "No opaque/system light-dark color may cover the wallpaper after capture.");
    assert.match(frozen.canvasOperations.find(op => op[0] === "draw")[3], /blur\(/,
      "Blur must be baked into the image instead of applied live to the panel backdrop.");
    const texture = frozen.rootStyle.getPropertyValue("--ds-frost-image"), src = video.src;
    const calls = frozen.videoCalls;
    for (let i = 0; i < 20; i++) { video.currentTime += 1; video.dispatch("loadeddata"); frozen.flushTimers(0); }
    assert.equal(state.frostCache.builds, 1, "Playback must reuse the texture instead of regenerating each frame or loop.");
    assert.equal(state.updateVideoOpacity({ themeId: "fixture", opacityUpdateKey: "f".repeat(64), revision: "c".repeat(20),
      bubbleOpacity: 0, surfaceOpacity: 0.7, composerOpacity: 0.2 }).applied, true);
    assert.equal(frozen.rootStyle.getPropertyValue("--ds-frost-image"), texture);
    assert.equal(frozen.rootStyle.getPropertyValue("--ds-composer-opacity"), "0.2");
    assert.equal(video.src, src); assert.deepEqual(frozen.videoCalls, calls);
    for (let i = 0; i < 20; i++) state.ensure({ root: false, parts: true });
    assert.equal(rootVisibilityChecks, 0, "Repeated discovery must not revive an unused mask visibility pass.");
    frozen.window.innerWidth = 1200;
    frozen.listeners.get("window:resize")?.();
    frozen.flushTimers(0);
    assert.equal(state.frostCache.builds, 2, "Viewport changes must rebuild the cached crop once.");
    state.cleanup();
    assert.equal(firstPanel.getAttribute("data-ds-frosted"), null);
    assert.equal(firstPanel.style.getPropertyValue("--ds-frost-x"), "5px");
    assert.equal(firstPanel.style.getPropertyPriority("--ds-frost-x"), "important");
    assert.equal(frozen.rootStyle.getPropertyValue("--ds-frost-image"), "");
    assert.equal([...frozen.timers.values()].filter(t => t.delay === 16).length, 0,
      "Cleanup must cancel the shared panel frame.");
  }
  const frostFallback = makeFixture({ overlayLayout: "portal", cachedFrost: true, frostEncodeFail: true });
  vm.runInNewContext(frostFallback.payloadFor({}, undefined, "data:video/mp4;base64,AA=="), frostFallback.context);
  const fallbackVideo = frostFallback.window.__CODEX_DREAM_SKIN_STATE__.videoLayer;
  fallbackVideo.readyState = 4; fallbackVideo.videoWidth = 1920; fallbackVideo.videoHeight = 1080;
  fallbackVideo.dispatch("loadeddata"); frostFallback.flushTimers(0);
  assert.equal(frostFallback.window.__CODEX_DREAM_SKIN_STATE__.frostCache.status, "fallback");
  assert.equal(frostFallback.partFixtures.menus[0].getAttribute("data-ds-frosted"), "true",
    "A failed texture must keep the opaque panel fallback instead of leaking underlying chat.");
  assert.equal(frostFallback.partFixtures.composer.getAttribute("data-ds-frosted"), null);
  frostFallback.window.__CODEX_DREAM_SKIN_STATE__.cleanup();

  const workFrost = makeFixture({ cachedFrost: true, workComposer: true });
  vm.runInNewContext(workFrost.payloadFor({}, undefined, "data:video/mp4;base64,AA=="), workFrost.context);
  assert.equal(workFrost.partFixtures.workBackdrop.getAttribute("data-ds-surface"), "clear",
    "Work's empty input backdrop must clear even when an inactive main precedes the visible chat.");
  for (const node of [workFrost.partFixtures.workBackdrop, workFrost.partFixtures.composer, workFrost.partFixtures.outerMain]) {
    assert.equal(node.getAttribute("data-ds-frosted"), null, "Input paint and structural main must not become cached panels.");
  }
  workFrost.window.__CODEX_DREAM_SKIN_STATE__.cleanup();

  const modernMessages = makeFixture({ nativeAppearance: "dark", modernMessages: true });
  vm.runInNewContext(modernMessages.payloadFor(), modernMessages.context);
  assert.equal(modernMessages.partFixtures.legacyMessage.getAttribute("data-ds-part"), "message",
    "The legacy message role attribute must remain supported.");
  assert.equal(modernMessages.partFixtures.userMessage.getAttribute("data-ds-part"), null,
    "Codex 26.818 full-width user anchors must not receive the public message part.");
  assert.equal(modernMessages.partFixtures.userMessageBubble.getAttribute("data-ds-part"), "message",
    "Codex 26.818 user bubbles must expose the public message part at their adaptive boundary.");
  assert.equal(modernMessages.partFixtures.assistantMessage.getAttribute("data-ds-part"), "message",
    "Codex 26.727 assistant message containers must expose the public message part.");

  const generic = makeFixture({ nativeAppearance: "dark", generic: true });
  vm.runInNewContext(generic.payloadFor(), generic.context);
  assert.equal(generic.partFixtures.sidebar.getAttribute("data-ds-part"), "sidebar");
  assert.equal(generic.partFixtures.main.getAttribute("data-ds-part"), "main");
  assert.equal(generic.partFixtures.composer.getAttribute("data-ds-part"), "composer");
  assert.equal(generic.partFixtures.input.getAttribute("data-ds-part"), null,
    "The composer wrapper, not its input, should receive the public part when available.");
  assert.equal(generic.partFixtures.unrelatedAside.getAttribute("data-ds-part"), null,
    "An aside inside the main content must not be exposed as the app sidebar.");
  assert.equal(generic.partFixtures.dialogInput.getAttribute("data-ds-part"), null,
    "Dialog inputs must not be mistaken for the app composer.");

  const modernComposer = makeFixture({
    nativeAppearance: "dark", generic: true, modernComposerLayout: true,
  });
  vm.runInNewContext(modernComposer.payloadFor(), modernComposer.context);
  assert.equal(modernComposer.partFixtures.composer.getAttribute("data-ds-part"), "composer",
    "The ComposerLayoutRoot wrapper must receive the public composer part.");
  assert.equal(modernComposer.partFixtures.composerFooter.getAttribute("data-ds-part"), null,
    "The broad composer fallback must not stop at ComposerLayoutFooter.");

  const genericSearch = makeFixture({
    nativeAppearance: "dark", generic: true, genericComposer: false, genericSearch: true,
  });
  vm.runInNewContext(genericSearch.payloadFor(), genericSearch.context);
  assert.equal(genericSearch.partFixtures.searchForm.getAttribute("data-ds-part"), null,
    "A generic search form must not be exposed as the app composer.");
  assert.equal(genericSearch.partFixtures.searchInput.getAttribute("data-ds-part"), null,
    "A generic search textbox must not be exposed as the app composer.");

  const genericSearchBeforeComposer = makeFixture({
    nativeAppearance: "dark", generic: true, genericComposer: true, genericSearch: true,
  });
  vm.runInNewContext(
    genericSearchBeforeComposer.payloadFor(), genericSearchBeforeComposer.context,
  );
  assert.equal(
    genericSearchBeforeComposer.partFixtures.searchInput.getAttribute("data-ds-part"), null,
    "A preceding search textbox must remain unmarked.",
  );
  assert.equal(
    genericSearchBeforeComposer.partFixtures.composer.getAttribute("data-ds-part"), "composer",
    "A preceding search textbox must not hide the real semantic composer.",
  );

  const genericHome = makeFixture({ nativeAppearance: "dark", generic: true, genericHome: true });
  vm.runInNewContext(genericHome.payloadFor(), genericHome.context);
  assert.equal(genericHome.partFixtures.main.getAttribute("data-ds-part"), "home",
    "The specific home part must win when generic home and main are one node.");
  assert.equal(genericHome.window.__CODEX_DREAM_SKIN_STATE__.scope.baseState, "home");

  const full = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(full.payloadFor({ art: { taskMode: "full" } }), full.context);
  assert.equal(full.attrs.get("data-dream-task-mode"), "full");
  assert.equal(full.attrs.get("data-dream-art-task-mode"), "full");

  const landscape = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(landscape.payloadFor({
    artMetadata: { wide: false, aspect: "wide", focusX: 0.5, focusY: 0.5, taskMode: "ambient" },
  }), landscape.context);
  assert.equal(landscape.attrs.get("data-dream-art-wide"), "true",
    "Landscape artwork classified as wide must use the immersive layout without requiring 16:9.");

  const video = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(video.payloadFor({}, undefined, "data:video/mp4;base64,AA=="), video.context);
  const videoState = video.window.__CODEX_DREAM_SKIN_STATE__;
  const videoLayer = video.nodes.get("codex-dream-skin-video");
  assert.equal(video.attrs.get("data-dream-media"), "video");
  assert.equal(video.attrs.get("data-dream-art-wide"), "true");
  assert.ok(videoLayer, "MP4 payloads must create a dedicated video background layer");
  assert.equal(videoLayer.muted, true);
  assert.equal(videoLayer.loop, true);
  assert.equal(videoLayer.autoplay, true);
  assert.equal(videoLayer.playsInline, true);
  assert.equal(videoLayer.paused, false);
  video.document.hidden = true;
  video.listeners.get("document:visibilitychange")();
  assert.equal(videoLayer.paused, true, "Hidden pages must pause the video background");
  assert.equal(videoState.cleanup(), true);
  assert.equal(video.nodes.has("codex-dream-skin-video"), false);
  assert.equal(video.listeners.has("document:visibilitychange"), false);

  const fileImage = makeFixture({ nativeAppearance: "dark" });
  const decodedImages = [];
  fileImage.window.Image = class {
    constructor() { decodedImages.push(this); }
    naturalWidth = 100;
    naturalHeight = 100;
  };
  vm.runInNewContext(
    fileImage.payloadFor({}, undefined, "dreamskin-file:image/png"), fileImage.context,
  );
  const imageState = fileImage.window.__CODEX_DREAM_SKIN_STATE__;
  const imageInput = fileImage.nodes.get("codex-dream-skin-media-file");
  assert.ok(imageInput, "Images must expose the private file bridge without creating a video");
  assert.equal(fileImage.nodes.has("codex-dream-skin-video"), false);
  assert.equal(decodedImages.length, 0, "Analysis must wait for the image file to be bound");
  imageInput.files = [{ name: "background.png", size: 128 * 1024 * 1024 + 1, type: "image/png" }];
  assert.equal(imageState.bindMediaFile(), false);
  imageInput.files = [{ name: "background.gif", size: 1, type: "image/gif" }];
  assert.equal(imageState.bindMediaFile(), false, "The file must match the validated media type");
  imageInput.files = [{ name: "background.png", size: 128 * 1024 * 1024, type: "image/png" }];
  assert.equal(imageState.bindMediaFile(), true);
  assert.equal(imageState.imageReady, false);
  decodedImages[0].onload();
  assert.equal(imageState.imageReady, true);
  assert.equal(fileImage.rootStyle.getPropertyValue("--dream-skin-art"), 'url("blob:fixture-1")');
  assert.equal(imageState.bindMediaFile(), true);
  decodedImages.at(-1).onerror();
  assert.match(imageState.imageError, /decode/i);
  assert.equal(imageState.imageReady, false);
  assert.deepEqual(fileImage.revoked, ["blob:fixture-1"]);
  const lateImageLoad = decodedImages.at(-1).onload;
  assert.equal(imageState.cleanup(), true);
  lateImageLoad();
  assert.equal(fileImage.window.__CODEX_DREAM_SKIN_STATE__, undefined);
  assert.deepEqual(fileImage.revoked, ["blob:fixture-1", "blob:fixture-2"]);
  assert.equal(fileImage.nodes.has("codex-dream-skin-media-file"), false);

  const fileVideo = makeFixture({ nativeAppearance: "dark" });
  const opacityUpdateKey = "a".repeat(64);
  vm.runInNewContext(
    fileVideo.payloadFor({ opacityUpdateKey, art: { bubbleOpacity: 0.2, surfaceOpacity: 0.6 } },
      undefined, "dreamskin-file:video/mp4"), fileVideo.context,
  );
  const fileVideoState = fileVideo.window.__CODEX_DREAM_SKIN_STATE__;
  const fileInput = fileVideo.nodes.get("codex-dream-skin-media-file");
  const fileVideoLayer = fileVideo.nodes.get("codex-dream-skin-video");
  assert.ok(fileInput, "File-backed MP4 payloads must expose the private CDP file bridge");
  assert.equal(fileVideoState.artUrl, null);
  assert.equal(fileVideoLayer.paused, true);
  const opacityRequest = {
    themeId: "fixture", opacityUpdateKey, revision: "1".repeat(20), bubbleOpacity: 0.37, surfaceOpacity: 0.61, composerOpacity: 0.18,
  };
  const opacitySnapshot = () => ({
    currentTime: fileVideoLayer.currentTime, src: fileVideoLayer.src, artUrl: fileVideoState.artUrl,
    paused: fileVideoLayer.paused, revision: fileVideoState.revision,
    styles: [...fileVideo.rootStyle.values], attributes: [...fileVideo.attrs],
    calls: fileVideo.videoCalls, revoked: [...fileVideo.revoked], metrics: { ...fileVideoState.metrics },
  });
  const unboundOpacitySnapshot = opacitySnapshot();
  assert.equal(fileVideoState.updateVideoOpacity(opacityRequest), false,
    "Opacity updates must not bind or start a video whose media file is still missing.");
  assert.deepEqual(opacitySnapshot(), unboundOpacitySnapshot);
  fileInput.files = [{ name: "background.mp4", size: 20 * 1024 * 1024, type: "video/mp4" }];
  assert.equal(fileVideoState.bindMediaFile(), true);
  assert.equal(fileVideoState.artUrl, "blob:fixture-1");
  assert.equal(fileVideoState.artUrlOwned, true);
  assert.equal(fileVideoLayer.src, "blob:fixture-1");
  assert.equal(fileVideoLayer.paused, false);
  fileVideoLayer.currentTime = 7.25;
  fileVideoLayer.readyState = 4;
  fileVideoLayer.videoWidth = 1920;
  fileVideoLayer.videoHeight = 1080;
  const playbackBeforeOpacity = {
    currentTime: fileVideoLayer.currentTime, src: fileVideoLayer.src, artUrl: fileVideoState.artUrl,
    calls: fileVideo.videoCalls, revoked: [...fileVideo.revoked],
  };
  const assertVideoPlaybackUnchanged = () => {
    assert.equal(fileVideo.window.__CODEX_DREAM_SKIN_STATE__, fileVideoState);
    assert.equal(fileVideo.nodes.get("codex-dream-skin-video"), fileVideoLayer);
    assert.equal(fileVideoState.videoLayer, fileVideoLayer);
    assert.equal(fileVideo.nodes.get("codex-dream-skin-media-file"), fileInput);
    assert.deepEqual({
      currentTime: fileVideoLayer.currentTime, src: fileVideoLayer.src, artUrl: fileVideoState.artUrl,
      calls: fileVideo.videoCalls, revoked: [...fileVideo.revoked],
    }, playbackBeforeOpacity, "Opacity-only saves must not reload, replay, pause, rebind or revoke the active video.");
  };
  assert.deepEqual({ ...fileVideoState.updateVideoOpacity(opacityRequest) }, {
    applied: true, themeId: "fixture", revision: opacityRequest.revision,
  });
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-bubble-opacity"), "0.37");
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-surface-opacity"), "0.61");
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-composer-opacity"), "0.18");
  assert.equal(fileVideoState.revision, opacityRequest.revision);
  assertVideoPlaybackUnchanged();
  fileVideoState.ensure({ root: true });
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-bubble-opacity"), "0.37");
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-surface-opacity"), "0.61");
  assert.equal(fileVideo.rootStyle.getPropertyValue("--ds-composer-opacity"), "0.18");
  assert.equal(fileVideoState.revision, opacityRequest.revision);
  assertVideoPlaybackUnchanged();

  const invalidOpacityRequests = [
    null, [], {},
    { ...opacityRequest, themeId: "another-theme" },
    { ...opacityRequest, opacityUpdateKey: "b".repeat(64) },
    { ...opacityRequest, opacityUpdateKey: "invalid-key" },
    { ...opacityRequest, revision: "invalid-revision" },
    { ...opacityRequest, extra: true },
    ...["bubbleOpacity", "surfaceOpacity", "composerOpacity"].flatMap(key =>
      [-0.1, 1.1, NaN, Infinity, "0.5", null].map(value => ({ ...opacityRequest, [key]: value }))),
  ];
  for (const request of invalidOpacityRequests) {
    const before = opacitySnapshot();
    assert.equal(fileVideoState.updateVideoOpacity(request), false,
      "Invalid or mismatched opacity requests must be rejected before any renderer changes.");
    assert.deepEqual(opacitySnapshot(), before);
    assertVideoPlaybackUnchanged();
  }
  fileVideo.window.__CODEX_DREAM_SKIN_DISABLED__ = true;
  const disabledOpacitySnapshot = opacitySnapshot();
  assert.equal(fileVideoState.updateVideoOpacity({ ...opacityRequest, revision: "2".repeat(20) }), false,
    "Saving opacity must never re-enable a disabled skin.");
  assert.deepEqual(opacitySnapshot(), disabledOpacitySnapshot);
  assertVideoPlaybackUnchanged();
  delete fileVideo.window.__CODEX_DREAM_SKIN_DISABLED__;
  assert.equal(fileVideoState.cleanup(), true);
  assert.deepEqual(fileVideo.revoked, ["blob:fixture-1"]);
  assert.equal(fileVideo.nodes.has("codex-dream-skin-media-file"), false);
  const oversizedFileVideo = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(
    oversizedFileVideo.payloadFor({}, undefined, "dreamskin-file:video/mp4"),
    oversizedFileVideo.context,
  );
  const oversizedInput = oversizedFileVideo.nodes.get("codex-dream-skin-media-file");
  oversizedInput.files = [{
    name: "background.mp4",
    size: 128 * 1024 * 1024 + 1,
    type: "video/mp4",
  }];
  assert.equal(oversizedFileVideo.window.__CODEX_DREAM_SKIN_STATE__.bindMediaFile(), false,
    "The renderer file bridge must reject MP4 files above 128 MiB");
  assert.equal(oversizedFileVideo.window.__CODEX_DREAM_SKIN_STATE__.artUrl, null);
  const invalidMediaSource = makeFixture({ nativeAppearance: "dark" });
  assert.throws(
    () => vm.runInNewContext(
      invalidMediaSource.payloadFor({}, undefined, "http://example.com/video.mp4"),
      invalidMediaSource.context,
    ),
    /invalid Dream Skin media source/,
  );

  const offTaskVideo = makeFixture({ nativeAppearance: "dark", generic: true });
  vm.runInNewContext(offTaskVideo.payloadFor(
    { art: { taskMode: "off" } }, undefined, "data:video/mp4;base64,AA==",
  ), offTaskVideo.context);
  assert.equal(offTaskVideo.window.__CODEX_DREAM_SKIN_STATE__.scope.baseState, "thread");
  const offTaskVideoLayer = offTaskVideo.nodes.get("codex-dream-skin-video");
  assert.equal(offTaskVideoLayer.paused, true,
    "Task mode off must pause video backgrounds on task routes");
  assert.equal(offTaskVideoLayer.hidden, true,
    "Task mode off must hide video backgrounds when exact shell selectors drift");
  assert.equal(offTaskVideo.attrs.get("data-dream-video-hidden"), "true");
  assert.match(
    css,
    /data-dream-video-hidden="true"[^\n]*#codex-dream-skin-video[\s\S]{0,220}display:\s*none\s*!important;/,
    "Renderer state must hide video backgrounds independently of route selectors",
  );
  offTaskVideo.selectorNodes.set('[data-testid="home-icon"]', [offTaskVideo.partFixtures.main]);
  offTaskVideo.selectorNodes.set(
    '[role="main"]:has([data-testid="home-icon"])', [offTaskVideo.partFixtures.main],
  );
  const offTaskObserver = offTaskVideo.observers.find((observer) => observer.options?.childList);
  offTaskObserver.callback([{ type: "childList" }]);
  offTaskVideo.flushTimers(80);
  assert.equal(offTaskVideo.window.__CODEX_DREAM_SKIN_STATE__.scope.baseState, "home");
  assert.equal(offTaskVideoLayer.hidden, false,
    "Task mode off must keep the video visible on the home route");
  assert.equal(offTaskVideoLayer.paused, false,
    "Returning home must resume an off-on-task video background");
  offTaskVideo.selectorNodes.delete('[data-testid="home-icon"]');
  offTaskVideo.selectorNodes.delete('[role="main"]:has([data-testid="home-icon"])');
  offTaskObserver.callback([{ type: "childList" }]);
  offTaskVideo.flushTimers(80);
  assert.equal(offTaskVideoLayer.hidden, true);
  assert.equal(offTaskVideoLayer.paused, true);

  const rejectedVideo = makeFixture({ nativeAppearance: "dark", videoPlayReject: true });
  vm.runInNewContext(
    rejectedVideo.payloadFor({}, undefined, "data:video/mp4;base64,AA=="), rejectedVideo.context,
  );
  await new Promise((resolve) => setImmediate(resolve));
  const rejectedVideoState = rejectedVideo.window.__CODEX_DREAM_SKIN_STATE__;
  assert.match(rejectedVideoState.videoError, /Autoplay rejected/);
  assert.equal(rejectedVideo.attrs.get("data-dream-video-status"), "error");
  assert.equal(rejectedVideo.nodes.get("codex-dream-skin-video").hidden, true,
    "A playback rejection must fall back to the theme background color");
  assert.match(
    css,
    /data-dream-video-status="error"[\s\S]{0,180}body\s*\{[\s\S]{0,100}background-color:\s*var\(--ds-bg\)/,
    "Video failures must restore the theme background color",
  );

  const mediaErrorVideo = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(
    mediaErrorVideo.payloadFor({}, undefined, "data:video/mp4;base64,AA=="),
    mediaErrorVideo.context,
  );
  const mediaErrorLayer = mediaErrorVideo.nodes.get("codex-dream-skin-video");
  mediaErrorLayer.error = { code: 3 };
  mediaErrorLayer.dispatch("error");
  assert.equal(mediaErrorVideo.window.__CODEX_DREAM_SKIN_STATE__.videoError, "Media error 3");
  assert.equal(mediaErrorLayer.hidden, true, "Media decode errors must hide the broken video layer");

  const staleVideoFailure = makeFixture({ nativeAppearance: "dark", deferFirstVideoPlay: true });
  vm.runInNewContext(
    staleVideoFailure.payloadFor({}, undefined, "data:video/mp4;base64,AA=="),
    staleVideoFailure.context,
  );
  const staleVideoState = staleVideoFailure.window.__CODEX_DREAM_SKIN_STATE__;
  vm.runInNewContext(
    staleVideoFailure.payloadFor({}, undefined, "data:video/mp4;base64,AQ=="),
    staleVideoFailure.context,
  );
  const replacementVideoState = staleVideoFailure.window.__CODEX_DREAM_SKIN_STATE__;
  assert.notEqual(replacementVideoState, staleVideoState);
  staleVideoFailure.rejectDeferredVideo();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(staleVideoFailure.window.__CODEX_DREAM_SKIN_STATE__, replacementVideoState);
  assert.notEqual(staleVideoFailure.attrs.get("data-dream-video-status"), "error",
    "A disposed video's delayed playback rejection must not poison its replacement");
  assert.equal(replacementVideoState.videoError, null);

  const explicitColors = {
    background: "#abc",
    panel: "#abcd",
    panelAlt: "#11223344",
    accent: "#010203",
    accentAlt: "rgba(4, 5, 6, .5)",
    secondary: "rgb(999, 2, 3)",
    highlight: "#abcdef",
    text: "#000",
    muted: "#fff8",
    line: "rgba(7, 8, 9, .25)",
  };
  const explicitLight = makeFixture({ nativeAppearance: "light" });
  vm.runInNewContext(explicitLight.payloadFor({
    appearance: "auto",
    colorMode: "explicit",
    explicitColorKeys: Object.keys(explicitColors),
    colors: explicitColors,
  }), explicitLight.context);
  const renderedColors = {
    background: "--ds-bg",
    panel: "--ds-panel",
    panelAlt: "--ds-panel-2",
    accent: "--ds-green",
    accentAlt: "--ds-lime",
    secondary: "--ds-cyan",
    highlight: "--ds-purple",
    text: "--ds-text",
    muted: "--ds-muted",
    line: "--ds-line",
  };
  for (const [key, variable] of Object.entries(renderedColors)) {
    assert.equal(explicitLight.rootStyle.values.get(variable), explicitColors[key],
      `Light auto appearance must preserve explicit ${key}`);
  }
  const publicColorVariables = {
    "--ds-theme-color-background": "background",
    "--ds-theme-color-panel": "panel",
    "--ds-theme-color-panel-alt": "panelAlt",
    "--ds-theme-color-accent": "accent",
    "--ds-theme-color-accent-alt": "accentAlt",
    "--ds-theme-color-secondary": "secondary",
    "--ds-theme-color-highlight": "highlight",
    "--ds-theme-color-text": "text",
    "--ds-theme-color-muted": "muted",
    "--ds-theme-color-line": "line",
  };
  for (const [variable, colorKey] of Object.entries(publicColorVariables)) {
    assert.equal(explicitLight.rootStyle.values.get(variable), explicitColors[colorKey],
      `${variable} must expose the validated theme color`);
  }
  const renderedRgb = {
    "--ds-bg-rgb": "170 187 204",
    "--ds-panel-rgb": "170 187 204",
    "--ds-panel-2-rgb": "17 34 51",
    "--ds-accent-rgb": "1 2 3",
    "--ds-accent-alt-rgb": "4 5 6",
    "--ds-secondary-rgb": "255 2 3",
    "--ds-highlight-rgb": "171 205 239",
    "--ds-text-rgb": "0 0 0",
    "--ds-muted-rgb": "255 255 255",
    "--ds-line-rgb": "7 8 9",
  };
  for (const [variable, expected] of Object.entries(renderedRgb)) {
    assert.equal(explicitLight.rootStyle.values.get(variable), expected,
      `${variable} must support official hex forms and clamp RGB channels`);
  }

  const contrastCases = [
    { accent: "#ffffff", lightInk: "rgb(0 0 0)", darkInk: "rgb(0 0 0)" },
    { accent: "#000000", lightInk: "rgb(255 255 255)", darkInk: "rgb(255 255 255)" },
    { accent: "#fff0", lightInk: "rgb(0 0 0)", darkInk: "rgb(255 255 255)" },
    { accent: "#00000000", lightInk: "rgb(0 0 0)", darkInk: "rgb(255 255 255)" },
    { accent: "rgba(255, 255, 255, 0.05)", lightInk: "rgb(0 0 0)", darkInk: "rgb(255 255 255)" },
    { accent: "rgba(999, 999, 999, 0.1)", lightInk: "rgb(0 0 0)", darkInk: "rgb(255 255 255)" },
  ];
  for (const nativeAppearance of ["light", "dark"]) {
    for (const { accent, lightInk, darkInk } of contrastCases) {
      const contrast = makeFixture({ nativeAppearance });
      vm.runInNewContext(contrast.payloadFor({
        appearance: "auto",
        colorMode: "explicit",
        explicitColorKeys: ["accent"],
        colors: { accent },
      }), contrast.context);
      assert.equal(contrast.rootStyle.values.get("--ds-green"), accent);
      assert.equal(
        contrast.rootStyle.values.get("--ds-on-accent"),
        nativeAppearance === "light" ? lightInk : darkInk,
        `Explicit ${accent} must keep readable button text in the ${nativeAppearance} shell`,
      );
    }
  }

  for (const { nativeAppearance, panel, expectedInk } of [
    { nativeAppearance: "light", panel: "#0000", expectedInk: "rgb(255 255 255)" },
    { nativeAppearance: "dark", panel: "#fff0", expectedInk: "rgb(0 0 0)" },
  ]) {
    const transparentSurfaces = makeFixture({ nativeAppearance });
    vm.runInNewContext(transparentSurfaces.payloadFor({
      appearance: "auto",
      colorMode: "explicit",
      explicitColorKeys: ["panel", "accent"],
      colors: {
        panel,
        accent: "rgba(0, 0, 0, 0)",
      },
    }), transparentSurfaces.context);
    assert.equal(
      transparentSurfaces.rootStyle.values.get("--ds-on-accent"),
      expectedInk,
      `Transparent accent ink must model the ${panel} composer RGB surface`,
    );
  }

  const adaptiveAccent = makeFixture({ nativeAppearance: "dark" });
  vm.runInNewContext(adaptiveAccent.payloadFor({
    colorMode: "explicit",
    explicitColorKeys: ["accent"],
    colors: { accent: "#ffffff" },
  }), adaptiveAccent.context);
  assert.equal(adaptiveAccent.rootStyle.values.get("--ds-on-accent"), "rgb(0 0 0)");
  vm.runInNewContext(adaptiveAccent.payloadFor(), adaptiveAccent.context);
  assert.equal(adaptiveAccent.rootStyle.values.has("--ds-on-accent"), false,
    "Reapplying an adaptive accent must restore the shell-specific CSS foreground default");

  rootObserver.callback([]);
  home.flushTimers(64);
  assert.equal(state.metrics.routePasses, 2, "Attribute safety pass must not be a route pass");
  const navigationHandler = home.listeners.get("navigation:navigate");
  assert.equal(typeof navigationHandler, "function");
  navigationHandler();
  home.flushTimers(180);
  assert.equal(state.metrics.navigationEvents, 1);
  assert.equal(state.metrics.routePasses, 3);

  const settings = makeFixture({ nativeAppearance: "light", settings: true });
  vm.runInNewContext(settings.payloadFor(), settings.context);
  assert.equal(settings.window.__CODEX_DREAM_SKIN_STATE__.scope.baseState, "settings");
  assert.equal(settings.window.__CODEX_DREAM_SKIN_STATE__.scope.level, "L0");
  assert.equal(settings.attrs.get("data-dream-skin"), "active");
  assert.equal(settings.document.adoptedStyleSheets.length, 1);

  const currentSettings = makeFixture({ nativeAppearance: "light", settingsPanel: true });
  vm.runInNewContext(currentSettings.payloadFor(), currentSettings.context);
  const currentSettingsScope = currentSettings.window.__CODEX_DREAM_SKIN_STATE__.scope;
  assert.equal(currentSettingsScope.baseState, "settings",
    "Codex 26.727 general-settings must classify as Settings without legacy appearance controls.");
  assert.equal(currentSettingsScope.level, "L0");
  assert.equal(currentSettingsScope.missingL1.length, 0);
  assert.equal(currentSettings.attrs.get("data-dream-skin"), "active");
  assert.equal(currentSettings.document.adoptedStyleSheets.length, 1);

  const explicit = makeFixture({ nativeAppearance: "light" });
  const result = vm.runInNewContext(explicit.payloadFor({ appearance: "dark", quote: "TEST QUOTE" }), explicit.context);
  assert.equal(result.shell, "dark", "Explicit appearance must beat native appearance");
  assert.equal(explicit.attrs.get("data-dream-shell"), "dark");
  const oldState = explicit.window.__CODEX_DREAM_SKIN_STATE__;
  vm.runInNewContext(explicit.payloadFor({ appearance: "dark" }), explicit.context);
  assert.equal(oldState.cleanup(), false, "A stale cleanup must not remove the replacement");
  const replacement = explicit.window.__CODEX_DREAM_SKIN_STATE__;
  assert.equal(explicit.document.adoptedStyleSheets.length, 1);
  assert.equal(replacement.cleanup(), true);
  assert.equal(explicit.document.adoptedStyleSheets.length, 0);
  assert.equal(explicit.attrs.size, 0);
  assert.equal(explicit.rootStyle.values.size, 0);
  assert.equal(explicit.window.__CODEX_DREAM_SKIN_STATE__, undefined);
  assert.ok([...explicit.domNodes].every((node) => node.getAttribute?.("data-ds-part") === null));
  assert.deepEqual(explicit.revoked, ["blob:fixture-1", "blob:fixture-2"]);

  const fallback = makeFixture({ nativeAppearance: "dark", adopted: false });
  vm.runInNewContext(fallback.payloadFor(), fallback.context);
  const fallbackState = fallback.window.__CODEX_DREAM_SKIN_STATE__;
  assert.equal(fallbackState.styleMode, "style");
  assert.ok(fallback.nodes.has("codex-dream-skin-style"));
  assert.equal(fallbackState.cleanup(), true);
  assert.equal(fallback.nodes.has("codex-dream-skin-style"), false);

  console.log(`PASS: unified renderer runtime (${path.basename(assetRoot)})`);
}

const fixture = { template: "" };
