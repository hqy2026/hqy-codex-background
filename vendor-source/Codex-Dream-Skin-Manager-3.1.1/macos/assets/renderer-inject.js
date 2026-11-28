// Canonical cross-platform renderer. Run tools/sync-runtime-assets.mjs after editing.
((cssText, artDataUrl, themeConfig) => {
  const SELECTOR_CONTRACT = {"schema":"codex-dream-skin-selectors/1","selectors":[{"key":"shell-main","selector":"main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"])","tier":"L1","scope":"all","required":true},{"key":"left-panel","selector":"aside.app-shell-left-panel","tier":"L1","scope":"all","required":true},{"key":"header-tint","selector":"header:is(.app-header-tint, [data-app-shell-header-edge-scroll], [class*=\"_Header_\"])","tier":"L1","scope":"all","required":true},{"key":"main-content-top-fade","selector":":is(.app-shell-main-content-top-fade, [class*=\"_MainContentTopFade_\"], [data-app-shell-main-content-top-fade]:empty)","tier":"L2","scope":"all","required":false},{"key":"home-icon","selector":"[data-testid=\"home-icon\"]","tier":"L1","scope":"home","required":true},{"key":"home-route","selector":"[role=\"main\"]:has([data-testid=\"home-icon\"])","tier":"L1","scope":"home","required":true},{"key":"home-route-css","selector":"[role=\"main\"]","tier":"L1","scope":"home","required":true},{"key":"home-banners","selector":".home-banners","tier":"L2","scope":"home","required":false},{"key":"composer-chrome","selector":":is(.composer-surface-chrome, [class*=\"_ComposerLayoutRoot_\"], [data-composer-surface-variant][data-composer-radius-variant])","tier":"L2","scope":"home+thread","required":false},{"key":"composer-toolbar","selector":":is(.composer-surface-chrome [class*=\"_footer_\"], [class*=\"_ComposerLayoutRoot_\"] [class*=\"_ComposerLayoutFooter_\"], [data-composer-surface-variant][data-composer-radius-variant] :is([data-composer-footer-responsive], [class*=\"_ComposerLayoutFooter_\"], [class*=\"_footer_\"]))","tier":"L2","scope":"home+thread","required":false},{"key":"home-utility","selector":":is([class*=\"_homeUtilityBar_\"], [class*=\"_ComposerHomeUtilityBar_\"])","tier":"L2","scope":"home","required":false},{"key":"game-source","selector":"[data-feature=\"game-source\"]","tier":"L2","scope":"home","required":false},{"key":"home-suggestions","selector":".group\\/home-suggestions","tier":"L2","scope":"home","required":false},{"key":"project-selector","selector":".group\\/project-selector","tier":"L2","scope":"home config","required":false},{"key":"markdown","selector":"[class*=\"_markdown\"]","tier":"L2","scope":"thread","required":false},{"key":"thread-surface","selector":".thread-scroll-container","tier":"L2","scope":"thread","required":false},{"key":"message","selector":":is([data-message-author-role], [data-local-conversation-user-anchor], [data-local-conversation-final-assistant])","tier":"L2","scope":"thread","required":false},{"key":"settings-panel","selector":"[data-settings-panel-slug=\"general-settings\"]","tier":"L2","scope":"settings","required":false},{"key":"appearance-radio","selector":"input[name=\"appearance-theme\"]","tier":"L2","scope":"settings","required":false},{"key":"overlay-menu","selector":"[role=\"menu\"]","tier":"L2","scope":"overlay","required":false},{"key":"overlay-dialog","selector":"[role=\"dialog\"]","tier":"L2","scope":"overlay","required":false},{"key":"overlay-picker","selector":":is([role=\"listbox\"], [cmdk-root], [data-cmdk-root], [data-composer-expanded-top-tray], .composer-home-top-menu, [class*=\"_ComposerTopMenuShell_\"], [class*=\"ComposerTopMenuShell-\"], [class*=\"_ComposerTopMenuPanel_\"], [class*=\"ComposerTopMenuPanel-\"])","tier":"L2","scope":"overlay","required":false},{"key":"overlay-question","selector":":is([data-codex-composer-request-navigation], [class~=\"@container/request-card\"])","tier":"L2","scope":"overlay","required":false},{"key":"overlay-popper","selector":"[data-radix-popper-content-wrapper]","tier":"L2","scope":"overlay","required":false}],"stableTestids":["app-shell-header-context-menu-surface","home-icon","theme-preview"]};
  const STATE_KEY = "__CODEX_DREAM_SKIN_STATE__";
  const DISABLED_KEY = "__CODEX_DREAM_SKIN_DISABLED__";
  const STYLE_REGISTRY_KEY = "__CODEX_DREAM_SKIN_STYLE_SHEETS__";
  const STYLE_ID = "codex-dream-skin-style";
  const SHELL_ATTR = "data-dream-shell";
  const PART_ATTR = "data-ds-part";
  const SURFACE_ATTR = "data-ds-surface";
  // Native neutral surface classes are shared by settings, side/bottom panes,
  // source cards, popovers and future screens. Never match bg-* indiscriminately:
  // selection, status, diff and image backgrounds are not interface surfaces.
  const SURFACE_CLASSES = [
    "bg-surface", "electron:bg-surface", "bg-surface-primary",
    "bg-surface-secondary", "bg-surface-tertiary", "bg-surface-elevated",
    "bg-surface-elevated-primary", "bg-surface-elevated-secondary",
    "bg-token-main-surface-primary", "bg-token-sidebar-surface-primary",
    "bg-token-dropdown-background",
  ];
  const NEUTRAL_SURFACE_SELECTOR = ':is(div, section, aside, main, nav, header, footer, form):is(' +
    SURFACE_CLASSES.map((name) => `[class~="${name}"]`).join(',') + ')';
  const SURFACE_BOUNDARIES = [
    'aside', '[role="dialog"]', '[role="menu"]', '[role="tooltip"]',
    '[data-summary-panel-variant]', '[data-radix-popper-content-wrapper] > div',
    '[data-composer-home-utility-bar-position="above"]',
    '[class*="_ComposerLayoutBody_"]',
    '[class~="group/diff-header"]',
    '[data-ds-part="sidebar"] .sidebar-navigation',
  ].join(',');
  const PROTECTED_SURFACE_CONTENT = [
    'button', 'input', 'textarea', 'pre', 'code', 'canvas', 'svg', 'img', 'video',
    'iframe', 'webview', '[contenteditable="true"]', '[role="button"]',
    '[role="tab"]', '[role="option"]', '[role="menuitem"]',
    '[role="menuitemcheckbox"]', '[role="menuitemradio"]',
    '[data-testid="theme-preview"]', '[data-ds-part="message"]',
    '[class*="_markdown"]',
  ].join(',');
  const COMPOSER_BORDER_BRIDGES = [
    "border-color", "border-top-color", "border-right-color", "border-bottom-color",
    "border-left-color", "border-width", "border-top-width", "border-right-width",
    "border-bottom-width", "border-left-width", "border-style", "border-top-style",
    "border-right-style", "border-bottom-style", "border-left-style",
  ].map((property) => ({
    property,
    variable: `--ds-community-composer-${property}`,
  })).filter(({ variable }) => cssText.includes(`${variable}:`));
  const ROOT_ATTRS = [
    "data-dream-skin", SHELL_ATTR,
    "data-dream-art-wide", "data-dream-art-safe", "data-dream-task-mode",
    "data-dream-art-safe-area", "data-dream-art-task-mode", "data-dream-art-aspect",
    "data-dream-art-ready", "data-dream-art-framing", "data-dream-art-position-mode",
    "data-dream-media", "data-dream-video-hidden", "data-dream-video-status", "data-dream-frost-hidden",
  ];
  const initialRoute = new URLSearchParams(String(location.search || ""))
    .get("initialRoute") || "";
  const pathname = String(location.pathname || "");
  const excludedPetSurface = location.protocol === "app:" && (
    pathname.endsWith("/avatar-overlay-composition-surface.html") ||
    initialRoute === "/avatar-overlay" || initialRoute.startsWith("/avatar-overlay/")
  );
  if (excludedPetSurface) {
    const previous = window[STATE_KEY];
    if (typeof previous?.cleanup === "function") previous.cleanup();
    window[DISABLED_KEY] = true;
    return;
  }
  const VERSION = __DREAM_SKIN_VERSION_JSON__;
  const STYLE_REVISION = __DREAM_SKIN_STYLE_REVISION_JSON__;
  const PAYLOAD_REVISION = __DREAM_SKIN_PAYLOAD_REVISION_JSON__;
  const THEME = themeConfig && typeof themeConfig === "object" ? themeConfig : {};
  const ART = THEME.art && typeof THEME.art === "object" ? THEME.art : {};
  const ART_METADATA = THEME.artMetadata && typeof THEME.artMetadata === "object"
    ? THEME.artMetadata : null;
  const OPACITY_UPDATE_KEY = typeof THEME.opacityUpdateKey === "string" && /^[a-f0-9]{64}$/.test(THEME.opacityUpdateKey)
    ? THEME.opacityUpdateKey : null;
  const ANALYSIS_CACHE_KEY = "__CODEX_DREAM_SKIN_ANALYSIS_CACHE__";
  const THEME_VARIABLES = [
    "--ds-bg", "--ds-panel", "--ds-panel-2", "--ds-green", "--ds-lime", "--ds-on-accent",
    "--ds-cyan", "--ds-purple", "--ds-text", "--ds-muted", "--ds-line",
    "--ds-bg-rgb", "--ds-panel-rgb", "--ds-panel-2-rgb", "--ds-accent-rgb",
    "--ds-accent-alt-rgb", "--ds-secondary-rgb", "--ds-highlight-rgb",
    "--ds-text-rgb", "--ds-muted-rgb", "--ds-line-rgb",
    "--dream-art-focus-x", "--dream-art-focus-y", "--dream-art-position",
    "--dream-art-framing-position", "--dream-art-background-size", "--dream-art-zoom",
    "--dream-art-position-x", "--dream-art-position-y",
    "--dream-skin-focus-x", "--dream-skin-focus-y", "--dream-skin-art-position",
    "--dream-skin-name", "--dream-skin-tagline", "--dream-skin-project-prefix",
    "--dream-skin-project-label", "--dream-skin-brand-subtitle", "--dream-skin-status",
    "--dream-skin-quote", "--dream-skin-art",
    "--ds-theme-color-background", "--ds-theme-color-panel",
    "--ds-theme-color-panel-alt", "--ds-theme-color-accent",
    "--ds-theme-color-accent-alt", "--ds-theme-color-secondary",
    "--ds-theme-color-highlight", "--ds-theme-color-text",
    "--ds-theme-color-muted", "--ds-theme-color-line",
    "--ds-theme-font-family", "--ds-theme-font-scale",
    "--ds-theme-surface-radius", "--ds-theme-surface-opacity",
    "--ds-theme-surface-blur", "--ds-theme-surface-border-alpha",
    "--ds-theme-surface-shadow", "--ds-theme-image-focus-x",
    "--ds-theme-image-focus-y", "--ds-theme-image-zoom",
    "--ds-theme-image-dim", "--ds-theme-image-task-intensity",
    "--ds-theme-density-scale", "--ds-theme-motion-level",
  ];
  const selectorByKey = new Map(SELECTOR_CONTRACT.selectors.map((entry) => [entry.key, entry]));
  const stableTestidSelector = (testid) => SELECTOR_CONTRACT.stableTestids?.includes(testid)
    ? `[data-testid="${testid}"]` : null;
  const installToken = {};
  const existingAnalysisCache = window[ANALYSIS_CACHE_KEY];
  const analysisCache = existingAnalysisCache && typeof existingAnalysisCache.get === "function" &&
    typeof existingAnalysisCache.set === "function" ? existingAnalysisCache : new Map();
  window[ANALYSIS_CACHE_KEY] = analysisCache;
  let artAnalysis = typeof THEME.artKey === "string" ? analysisCache.get(THEME.artKey) ?? null : null;
  let analysisTimer = null;
  let rootObserver = null;
  let partObserver = null;
  let bodyReadyHandler = null;
  let styleMode = null;
  let styleNode = null;
  let styleSheet = null;
  let motionQuery = null;
  let motionHandler = null;
  let visibilityHandler = null;
  let videoErrorHandler = null;
  let videoFailure = null;
  let videoDisposed = false;
  const now = () => typeof performance === "object" && typeof performance.now === "function"
    ? performance.now() : Date.now();
  const metrics = {
    ensureCalls: 0,
    rootPasses: 0,
    routePasses: 0,
    layoutReads: 0,
    attributeWrites: 0,
    styleWrites: 0,
    styleRepairs: 0,
    partPasses: 0,
    partWrites: 0,
    navigationEvents: 0,
    safetyPasses: 0,
    analysisRuns: 0,
    analysisCacheHits: artAnalysis ? 1 : 0,
    firstEnsureMs: null,
    analysisMs: null,
  };

  const previous = window[STATE_KEY];
  if (typeof previous?.cleanup === "function") previous.cleanup();
  window[DISABLED_KEY] = false;

  const existingStyleRegistry = window[STYLE_REGISTRY_KEY];
  const styleRegistry = existingStyleRegistry instanceof Set ? existingStyleRegistry : new Set();
  window[STYLE_REGISTRY_KEY] = styleRegistry;
  const dataMime = /^data:([^;,]+)/.exec(artDataUrl)?.[1] || null;
  const fileMime = /^dreamskin-file:(image\/(?:png|jpeg|webp|gif)|video\/mp4)$/.exec(artDataUrl)?.[1] || null;
  const fileMediaSource = Boolean(fileMime);
  if (!dataMime && !fileMediaSource) throw new Error("Rejected an invalid Dream Skin media source");
  const artMime = fileMime || dataMime;
  const mediaExtensions = { "image/png": /\.(?:png|apng)$/i, "image/jpeg": /\.jpe?g$/i,
    "image/webp": /\.webp$/i, "image/gif": /\.gif$/i, "video/mp4": /\.mp4$/i };
  let imageProbe = null;
  const FROST_ATTR = "data-ds-frosted";
  const frostCanvas = document?.createElement?.("canvas");
  const frostCache = { supported: typeof frostCanvas?.getContext === "function" && typeof getComputedStyle === "function",
    status: "waiting", builds: 0, width: 0, height: 0, key: null };
  let frostImage = null;
  let frostJob = null;
  let frostJobIsIdle = false;
  const frostPanels = new Map();
  const artMediaType = artMime === "video/mp4" ? "video" : "image";
  let artUrlOwned = !fileMediaSource;
  let artUrl = (() => {
    if (fileMediaSource) return null;
    const comma = artDataUrl.indexOf(",");
    const binary = atob(artDataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return URL.createObjectURL(new Blob([bytes], { type: artMime }));
  })();
  const videoLayer = artMediaType === "video" && document?.createElement
    ? document.createElement("video") : null;
  const mediaFileInput = fileMediaSource && document?.createElement
    ? document.createElement("input") : null;
  const playbackRate = typeof ART.playbackRate === "number" && Number.isFinite(ART.playbackRate)
    ? Math.max(0.25, Math.min(2, ART.playbackRate)) : 1;
  if (videoLayer) {
    videoLayer.id = "codex-dream-skin-video";
    videoLayer.muted = true;
    videoLayer.defaultMuted = true;
    videoLayer.loop = true;
    videoLayer.autoplay = true;
    videoLayer.playsInline = true;
    videoLayer.preload = "auto";
    videoLayer.defaultPlaybackRate = playbackRate;
    videoLayer.playbackRate = playbackRate;
    videoLayer.disablePictureInPicture = true;
    videoLayer.setAttribute("aria-hidden", "true");
    videoLayer.setAttribute("tabindex", "-1");
  }
  if (mediaFileInput) {
    mediaFileInput.id = "codex-dream-skin-media-file";
    mediaFileInput.type = "file";
    mediaFileInput.accept = artMime === "image/png" ? "image/png,.png,.apng" : artMime;
    mediaFileInput.hidden = true;
    mediaFileInput.setAttribute("aria-hidden", "true");
    mediaFileInput.setAttribute("tabindex", "-1");
  }

  const failVideo = (error) => {
    if (!videoLayer || videoFailure || videoDisposed || error?.name === "AbortError") return;
    const currentState = window[STATE_KEY];
    if (currentState && currentState.installToken !== installToken) return;
    if (!currentState && window[DISABLED_KEY]) return;
    const mediaCode = Number(videoLayer.error?.code) || 0;
    const detail = typeof error?.message === "string" ? error.message.trim() : "";
    videoFailure = detail || (mediaCode ? `Media error ${mediaCode}` : "Video playback failed");
    if (currentState?.installToken === installToken) currentState.videoError = videoFailure;
    const root = document.documentElement;
    root?.setAttribute("data-dream-video-status", "error");
    root?.setAttribute("data-dream-video-hidden", "true");
    videoLayer.hidden = true;
    videoLayer.pause?.();
  };
  if (videoLayer) {
    videoErrorHandler = () => failVideo();
    videoLayer.addEventListener?.("error", videoErrorHandler);
    if (artUrl) videoLayer.src = artUrl;
  }

  const bindMediaFile = () => {
    const file = mediaFileInput?.files?.[0];
    if (!file || videoDisposed || videoFailure ||
        window[STATE_KEY]?.installToken !== installToken ||
        file.size < 1 || file.size > 128 * 1024 * 1024 ||
        !mediaExtensions[artMime]?.test(file.name || "") ||
        file.type && file.type !== artMime && !(artMime === "image/png" && file.type === "image/apng")) return false;
    const previousUrl = artUrl;
    const previousOwned = artUrlOwned;
    artUrl = URL.createObjectURL(file);
    artUrlOwned = true;
    const state = window[STATE_KEY];
    if (state?.installToken === installToken) {
      state.artUrl = artUrl;
      state.artUrlOwned = true;
    }
    if (videoLayer) {
      videoLayer.src = artUrl;
      videoLayer.load?.();
    } else {
      if (imageProbe) { imageProbe.onload = null; imageProbe.onerror = null; imageProbe.src = ""; }
      state.imageReady = false;
      state.imageError = null;
      const boundUrl = artUrl;
      const probe = imageProbe = new window.Image();
      const isCurrent = () => !videoDisposed && window[STATE_KEY]?.installToken === installToken && artUrl === boundUrl;
      probe.onload = () => {
        if (!isCurrent()) return;
        if (!(probe.naturalWidth > 0 && probe.naturalHeight > 0)) {
          probe.onerror();
          return;
        }
        state.imageReady = true;
        ensure({ root: true });
        startArtAnalysis();
      };
      probe.onerror = () => {
        if (!isCurrent()) return;
        state.imageReady = false;
        state.imageError = "Image decode failed";
        setStyleProperty(document.documentElement, "--dream-skin-art", "none");
      };
      probe.src = artUrl;
    }
    if (previousUrl && previousOwned) URL.revokeObjectURL(previousUrl);
    syncVideoPlayback();
    prepareFrostSource();
    return true;
  };

  const captureFrost = () => {
    frostJob = null;
    if (!frostCache.supported || videoDisposed || window[DISABLED_KEY] || document.hidden) return;
    const source = videoLayer || frostImage;
    const sw = source?.videoWidth || source?.naturalWidth, sh = source?.videoHeight || source?.naturalHeight;
    if (!sw || !sh || videoLayer && videoLayer.readyState < 2) return;
    const root = document.documentElement;
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!(vw > 0 && vh > 0)) return;
    const key = [artUrl, vw, vh, root.getAttribute(SHELL_ATTR), ART.zoom, ART.positionX, ART.positionY].join("|");
    if (frostCache.key === key) return;
    frostCache.key = key;
    const started = now();
    try {
      // Bake only wallpaper pixels, never the DOM or chat text. The opaque
      // canvas allows panels to cover text without a live underlay mask.
      const scale = Math.min(1, 960 / vw, 640 / vh);
      frostCanvas.width = Math.max(1, Math.round(vw * scale));
      frostCanvas.height = Math.max(1, Math.round(vh * scale));
      const ctx = frostCanvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Canvas context unavailable");
      const paint = getComputedStyle(root);
      ctx.fillStyle = `rgb(${paint.getPropertyValue("--ds-panel-rgb").trim() || "25 28 34"})`;
      ctx.fillRect(0, 0, frostCanvas.width, frostCanvas.height);
      const fit = Math.max(vw / sw, vh / sh), zoom = clamp(Number(ART.zoom) || 1, 1, 2);
      const position = videoLayer ? getComputedStyle(videoLayer).objectPosition
        : root.style.getPropertyValue("--dream-art-framing-position") || "50% 50%";
      const tokens = String(position || "50% 50%").split(/\s+/);
      const offset = (token, space) => token?.endsWith("%") ? space * parseFloat(token) / 100
        : Number.isFinite(parseFloat(token)) ? parseFloat(token) : space / 2;
      const x = vw / 2 + (offset(tokens[0], vw - sw * fit) - vw / 2) * zoom;
      const y = vh / 2 + (offset(tokens[1], vh - sh * fit) - vh / 2) * zoom;
      ctx.filter = `blur(${Math.max(8, 22 * scale)}px) saturate(80%)`;
      ctx.drawImage(source, x * scale, y * scale, sw * fit * zoom * scale, sh * fit * zoom * scale);
      ctx.filter = "none";
      // Apply tint through the panel's CSS gradient. Native light-dark()
      // values are not accepted by Canvas fillStyle and would retain the
      // previous opaque base color, covering the captured wallpaper.
      const image = frostCanvas.toDataURL("image/jpeg", 0.86);
      setStyleProperty(root, "--ds-frost-image", `url("${image}")`);
      setStyleProperty(root, "--ds-frost-size", `${vw}px ${vh}px`);
      Object.assign(frostCache, { status: "ready", builds: frostCache.builds + 1,
        width: frostCanvas.width, height: frostCanvas.height });
      metrics.frostBuildMs = (metrics.frostBuildMs || 0) + now() - started;
    } catch {
      // A solid opaque fallback remains safe if decoding or canvas fails.
      frostCache.status = "fallback";
      root.style.removeProperty("--ds-frost-image");
    }
  };
  const queueFrostCapture = () => {
    if (!frostCache.supported || frostJob !== null || videoDisposed || document.hidden) return;
    frostJobIsIdle = typeof window.requestIdleCallback === "function";
    frostJob = frostJobIsIdle ? window.requestIdleCallback(captureFrost, { timeout: 250 })
      : setTimeout(captureFrost, 0);
  };
  const prepareFrostSource = () => {
    if (!frostCache.supported || !artUrl || videoDisposed) return;
    if (videoLayer) { queueFrostCapture(); return; }
    if (frostImage?.src === artUrl || typeof window.Image !== "function") return;
    if (frostImage) { frostImage.onload = null; frostImage.onerror = null; frostImage.src = ""; }
    const probe = frostImage = new window.Image();
    const sourceUrl = artUrl;
    probe.onload = () => { if (!videoDisposed && sourceUrl === artUrl) queueFrostCapture(); };
    probe.onerror = () => { frostCache.status = "fallback"; };
    probe.src = sourceUrl;
  };
  const frostResize = () => { queueFrostCapture(); for (const entry of frostPanels.values()) entry.schedule(); };
  const frostScroll = event => {
    // Internal list scrolling does not move its panel; only moving ancestors
    // require a new texture offset, never the whole underlay tree.
    for (const [node, entry] of frostPanels) if (event.target !== node && event.target?.contains?.(node)) entry.schedule();
  };
  if (frostCache.supported) {
    videoLayer?.addEventListener?.("loadeddata", queueFrostCapture);
    window.addEventListener?.("resize", frostResize);
    document.addEventListener?.("scroll", frostScroll, true);
  }

  const syncVideoPlayback = () => {
    if (!videoLayer) return;
    const state = window[STATE_KEY];
    const root = document.documentElement;
    const taskMode = root?.getAttribute("data-dream-task-mode") ||
      root?.getAttribute("data-dream-art-task-mode");
    const hiddenByTaskMode = taskMode === "off" && state?.scope?.baseState === "thread";
    const shouldHide = hiddenByTaskMode || Boolean(videoFailure);
    root?.setAttribute("data-dream-video-hidden", shouldHide ? "true" : "false");
    videoLayer.hidden = shouldHide;
    if (!artUrl) {
      videoLayer.pause?.();
      return;
    }
    if (videoFailure || document.hidden || motionQuery?.matches || hiddenByTaskMode) {
      videoLayer.pause?.();
      return;
    }
    if (videoLayer.paused) {
      try {
        const playback = videoLayer.play?.();
        playback?.catch?.(failVideo);
      } catch (error) {
        failVideo(error);
      }
    }
  };

  const ensureMediaLayer = () => {
    if (!document.body) return;
    if (mediaFileInput && mediaFileInput.parentElement !== document.body) {
      document.body.appendChild(mediaFileInput);
    }
    if (videoLayer && videoLayer.parentElement !== document.body) document.body.appendChild(videoLayer);
    syncVideoPlayback();
  };

  const cssString = (value) => JSON.stringify(String(value ?? ""));

  const setStyleProperty = (root, name, value) => {
    if (root.style.getPropertyValue(name) !== value) {
      root.style.setProperty(name, value);
      metrics.styleWrites += 1;
    }
  };

  const setAttribute = (root, name, value) => {
    const normalized = String(value);
    if (root.getAttribute(name) !== normalized) {
      root.setAttribute(name, normalized);
      metrics.attributeWrites += 1;
    }
  };

  const parseRgb = (value) => {
    if (!value || value === "transparent") return null;
    const hex = String(value).trim().match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hex) {
      const digits = hex[1];
      const rgbHex = digits.length <= 4
        ? digits.slice(0, 3).split("").map((digit) => `${digit}${digit}`).join("")
        : digits.slice(0, 6);
      const alphaHex = digits.length === 4
        ? `${digits[3]}${digits[3]}`
        : digits.length === 8 ? digits.slice(6, 8) : "ff";
      const number = Number.parseInt(rgbHex, 16);
      return {
        r: number >> 16,
        g: (number >> 8) & 255,
        b: number & 255,
        alpha: Number.parseInt(alphaHex, 16) / 255,
      };
    }
    const m = String(value).trim().match(
      /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i,
    );
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      alpha: m[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(m[4]))),
    };
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const rgbString = (value) => {
    const rgb = parseRgb(value);
    return rgb ? [rgb.r, rgb.g, rgb.b]
      .map((channel) => Math.round(clamp(channel, 0, 255)))
      .join(" ") : null;
  };

  const rgbToHex = ({ r, g, b }) => `#${[r, g, b]
    .map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;

  const relativeLuminance = ({ r, g, b }) => {
    const channels = [r, g, b].map((value) => {
      const normalized = clamp(value, 0, 255) / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };

  const compositeColor = (value, background, alphaOverride = null) => {
    const foreground = parseRgb(value);
    if (!foreground) return background;
    const alpha = clamp(alphaOverride ?? foreground.alpha ?? 1, 0, 1);
    return {
      r: clamp(foreground.r, 0, 255) * alpha + background.r * (1 - alpha),
      g: clamp(foreground.g, 0, 255) * alpha + background.g * (1 - alpha),
      b: clamp(foreground.b, 0, 255) * alpha + background.b * (1 - alpha),
    };
  };

  let surfaceOpacity = typeof ART.surfaceOpacity === "number" && Number.isFinite(ART.surfaceOpacity)
    ? clamp(ART.surfaceOpacity, 0, 1) : 0.3;
  let composerOpacity = typeof ART.composerOpacity === "number" && Number.isFinite(ART.composerOpacity)
    ? clamp(ART.composerOpacity, 0, 1) : surfaceOpacity;

  const readableAccentInk = (accent, panel) => {
    // The send button sits on the composer surface, which renders panel RGB
    // at the configured surface opacity, not the panel color's alpha. Compare against
    // both possible backdrop extremes so artwork cannot flip the decision.
    const luminances = [0, 255].map((backdrop) => {
      const surface = compositeColor(
        panel,
        { r: backdrop, g: backdrop, b: backdrop },
        composerOpacity,
      );
      return relativeLuminance(compositeColor(accent, surface));
    });
    const whiteContrast = Math.min(...luminances.map((value) => 1.05 / (value + 0.05)));
    const blackContrast = Math.min(...luminances.map((value) => (value + 0.05) / 0.05));
    return whiteContrast >= blackContrast ? "rgb(255 255 255)" : "rgb(0 0 0)";
  };

  const rgbToHsl = ({ r, g, b }) => {
    const values = [r, g, b].map((value) => value / 255);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const lightness = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: lightness };
    const delta = max - min;
    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let hue;
    if (max === values[0]) hue = (values[1] - values[2]) / delta + (values[1] < values[2] ? 6 : 0);
    else if (max === values[1]) hue = (values[2] - values[0]) / delta + 2;
    else hue = (values[0] - values[1]) / delta + 4;
    return { h: hue * 60, s: saturation, l: lightness };
  };

  const hslToRgb = ({ h, s, l }) => {
    const hue = ((h % 360) + 360) % 360 / 360;
    if (s === 0) {
      const neutral = Math.round(l * 255);
      return { r: neutral, g: neutral, b: neutral };
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (offset) => {
      let t = hue + offset;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return { r: channel(1 / 3) * 255, g: channel(0) * 255, b: channel(-1 / 3) * 255 };
  };

  const detectShellAppearance = () => {
    const root = document.documentElement;
    if (root?.classList?.contains("electron-dark")) return "dark";
    if (root?.classList?.contains("electron-light")) return "light";
    try { return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; } catch {}
    return "light";
  };

  const makeAdaptivePalette = (sample, shell) => {
    const source = sample || { r: 108, g: 126, b: 136 };
    const hsl = rgbToHsl(source);
    const hue = hsl.s < 0.12 ? 214 : hsl.h;
    const saturation = clamp(hsl.s, 0.38, 0.72);
    const accent = hslToRgb({ h: hue, s: saturation, l: shell === "light" ? 0.42 : 0.66 });
    const accentAlt = hslToRgb({ h: hue + 12, s: saturation * 0.82, l: shell === "light" ? 0.52 : 0.73 });
    const secondary = hslToRgb({ h: hue - 24, s: saturation * 0.64, l: shell === "light" ? 0.56 : 0.62 });
    const highlight = hslToRgb({ h: hue + 24, s: saturation * 0.76, l: shell === "light" ? 0.36 : 0.58 });
    const neutral = (lightness, chroma = 0.08) => rgbToHex(hslToRgb({ h: hue, s: chroma, l: lightness }));
    return shell === "light" ? {
      background: neutral(0.965, 0.07),
      panel: neutral(0.987, 0.035),
      panelAlt: neutral(0.945, 0.09),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.13, 0.10),
      muted: neutral(0.42, 0.08),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .24)`,
    } : {
      background: neutral(0.055, 0.045),
      panel: neutral(0.085, 0.04),
      panelAlt: neutral(0.125, 0.05),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.93, 0.025),
      muted: neutral(0.69, 0.03),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .28)`,
    };
  };

  const resolvedShell = () => {
    if (THEME.appearance === "light" || THEME.appearance === "dark") return THEME.appearance;
    // Image luminance may tune accents and scrims, but auto appearance follows
    // Codex/ChatGPT (or the OS fallback) so a bright wallpaper cannot flip a
    // native dark session back to a light shell after analysis.
    return detectShellAppearance();
  };

  const applyTheme = (root, shell) => {
    const declaredColors = THEME.colors && typeof THEME.colors === "object" ? THEME.colors : {};
    const legacyPalette = THEME.palette && typeof THEME.palette === "object" ? THEME.palette : {};
    // macOS themes use the full `colors` contract; older Windows themes used
    // `palette.accent`. Accept both while keeping one renderer source.
    const colors = Object.keys(declaredColors).length ? declaredColors : legacyPalette;
    const hasExplicitKeyList = Array.isArray(THEME.explicitColorKeys);
    const explicit = new Set(hasExplicitKeyList ? THEME.explicitColorKeys : []);
    if (!hasExplicitKeyList && (THEME.colorMode === "explicit" || !Object.hasOwn(THEME, "colorMode"))) {
      for (const key of Object.keys(declaredColors)) explicit.add(key);
    }
    if (typeof legacyPalette.accent === "string") explicit.add("accent");
    const adaptive = makeAdaptivePalette(artAnalysis?.accentRgb, shell);
    const legacyLight = (THEME.appearance === undefined || THEME.appearance === "auto")
      && THEME.colorMode !== "explicit" && shell === "light";
    const structural = new Set(["background", "panel", "panelAlt", "text", "muted"]);
    const pick = (name) => {
      const allowExplicit = explicit.has(name) && !(legacyLight && structural.has(name));
      return allowExplicit && typeof colors[name] === "string" ? colors[name] : adaptive[name];
    };
    const accent = pick("accent");
    const accentAlt = explicit.has("accentAlt") ? pick("accentAlt") : (explicit.has("accent") ? accent : adaptive.accentAlt);
    const variables = {
      "--ds-bg": pick("background"),
      "--ds-panel": pick("panel"),
      "--ds-panel-2": pick("panelAlt"),
      "--ds-green": accent,
      "--ds-lime": accentAlt,
      "--ds-cyan": pick("secondary"),
      "--ds-purple": pick("highlight"),
      "--ds-text": pick("text"),
      "--ds-muted": pick("muted"),
      "--ds-line": explicit.has("line") && typeof colors.line === "string" ? colors.line : adaptive.line,
    };

    for (const [name, value] of Object.entries(variables)) {
      if (typeof value === "string" && value) setStyleProperty(root, name, value);
    }
    if (explicit.has("accent")) {
      const accentInk = readableAccentInk(
        accent,
        variables["--ds-panel"],
      );
      if (accentInk) setStyleProperty(root, "--ds-on-accent", accentInk);
    }
    const publicColors = {
      "--ds-theme-color-background": variables["--ds-bg"],
      "--ds-theme-color-panel": variables["--ds-panel"],
      "--ds-theme-color-panel-alt": variables["--ds-panel-2"],
      "--ds-theme-color-accent": variables["--ds-green"],
      "--ds-theme-color-accent-alt": variables["--ds-lime"],
      "--ds-theme-color-secondary": variables["--ds-cyan"],
      "--ds-theme-color-highlight": variables["--ds-purple"],
      "--ds-theme-color-text": variables["--ds-text"],
      "--ds-theme-color-muted": variables["--ds-muted"],
      "--ds-theme-color-line": variables["--ds-line"],
    };
    for (const [name, value] of Object.entries(publicColors)) {
      if (typeof value === "string" && value) setStyleProperty(root, name, value);
    }
    setStyleProperty(root, "--ds-theme-surface-radius", "12px");
    setStyleProperty(root, "--ds-theme-surface-opacity", "1");
    setStyleProperty(root, "--ds-theme-surface-blur", "0px");
    setStyleProperty(root, "--ds-theme-font-family", "system");
    setStyleProperty(root, "--ds-theme-font-scale", "1");
    setStyleProperty(root, "--ds-theme-surface-border-alpha", "0.14");
    setStyleProperty(root, "--ds-theme-surface-shadow", "soft");
    setStyleProperty(root, "--ds-theme-image-zoom", "1");
    setStyleProperty(root, "--ds-theme-image-dim", "0");
    setStyleProperty(root, "--ds-theme-image-task-intensity", "0.35");
    setStyleProperty(root, "--ds-theme-density-scale", "standard");
    setStyleProperty(root, "--ds-theme-motion-level", "standard");
    const rgbVariables = {
      "--ds-bg-rgb": variables["--ds-bg"],
      "--ds-panel-rgb": variables["--ds-panel"],
      "--ds-panel-2-rgb": variables["--ds-panel-2"],
      "--ds-accent-rgb": variables["--ds-green"],
      "--ds-accent-alt-rgb": variables["--ds-lime"],
      "--ds-secondary-rgb": variables["--ds-cyan"],
      "--ds-highlight-rgb": variables["--ds-purple"],
      "--ds-text-rgb": variables["--ds-text"],
      "--ds-muted-rgb": variables["--ds-muted"],
      "--ds-line-rgb": variables["--ds-line"],
    };
    for (const [name, value] of Object.entries(rgbVariables)) {
      const rgb = rgbString(value);
      if (rgb) setStyleProperty(root, name, rgb);
    }
    setStyleProperty(root, "--dream-skin-name", cssString(THEME.name || "Codex Dream Skin"));
    setStyleProperty(root, "--dream-skin-tagline", cssString(THEME.tagline || "Make something wonderful."));
    setStyleProperty(root, "--dream-skin-quote", cssString(THEME.quote || "MAKE SOMETHING WONDERFUL"));
    setStyleProperty(root, "--dream-skin-brand-subtitle", cssString(
      THEME.brandSubtitle || "CODEX DREAM SKIN",
    ));
    setStyleProperty(root, "--dream-skin-status", cssString(THEME.statusText || "DREAM SKIN ONLINE"));
    setStyleProperty(root, "--dream-skin-project-prefix", cssString(THEME.projectPrefix || "选择项目 · "));
    setStyleProperty(root, "--dream-skin-project-label", cssString(THEME.projectLabel || "◉  选择项目"));
  };

  const applyArtMetadata = (root) => {
    const profile = artAnalysis || ART_METADATA;
    const inferredSafe = profile?.safeArea || "center";
    const safeArea = ART.safeArea && ART.safeArea !== "auto" ? ART.safeArea : inferredSafe;
    const canonicalSafe = ["left", "right", "center", "none"].includes(safeArea)
      ? safeArea : "center";
    const focusX = typeof ART.focusX === "number" ? ART.focusX
      : profile?.focusX ?? (safeArea === "left" ? 0.72 : safeArea === "right" ? 0.28 : 0.5);
    const focusY = typeof ART.focusY === "number" ? ART.focusY : profile?.focusY ?? 0.5;
    const taskMode = ART.taskMode && ART.taskMode !== "auto"
      ? ART.taskMode : profile?.taskMode || "ambient";
    const bubbleOpacity = typeof ART.bubbleOpacity === "number"
      ? clamp(ART.bubbleOpacity, 0, 1) : 0;
    const wide = artMediaType === "video" || profile?.wide ||
      profile?.aspect === "wide" || profile?.aspect === "ultrawide";
    const aspect = profile?.aspect || "unknown";
    const focusXValue = `${(clamp(focusX, 0, 1) * 100).toFixed(2)}%`;
    const focusYValue = `${(clamp(focusY, 0, 1) * 100).toFixed(2)}%`;

    // Framing is intentionally expressed as CSS variables rather than DOM
    // measurements. The same payload therefore works in the Windows and
    // macOS renderers, while legacy themes continue to use their focus data.
    const framingKeys = ["positionX", "positionY", "zoom", "positionMode"];
    const hasFramingValues = framingKeys.some((key) => Object.hasOwn(ART, key));
    const framingEnabled = ART.framingEnabled === true || hasFramingValues;
    const positionX = typeof ART.positionX === "number" ? clamp(ART.positionX, -1, 1) : 0;
    const positionY = typeof ART.positionY === "number" ? clamp(ART.positionY, -1, 1) : 0;
    const zoom = typeof ART.zoom === "number" ? clamp(ART.zoom, 1, 2) : 1;
    const positionMode = ART.positionMode === "free" ? "free" : "locked";
    const movementScale = positionMode === "free" ? 100 : 50;
    const framingPosition = `${(50 + positionX * movementScale).toFixed(2)}% ` +
      `${(50 + positionY * movementScale).toFixed(2)}%`;
    const backgroundSize = zoom === 1 ? "cover" : `${(zoom * 100).toFixed(2)}% auto`;

    setAttribute(root, "data-dream-art-wide", wide ? "true" : "false");
    setAttribute(root, "data-dream-art-safe", canonicalSafe);
    setAttribute(root, "data-dream-task-mode", taskMode);
    setAttribute(root, "data-dream-art-safe-area", safeArea);
    setAttribute(root, "data-dream-art-task-mode", taskMode);
    setAttribute(root, "data-dream-art-aspect", aspect);
    setAttribute(root, "data-dream-art-ready", artAnalysis ? "true" : "false");
    setAttribute(root, "data-dream-art-framing", framingEnabled ? "true" : "false");
    setAttribute(root, "data-dream-art-position-mode", positionMode);
    setAttribute(root, "data-dream-media", artMediaType);
    setStyleProperty(root, "--dream-art-focus-x", focusXValue);
    setStyleProperty(root, "--dream-art-focus-y", focusYValue);
    setStyleProperty(root, "--dream-art-position", `${focusXValue} ${focusYValue}`);
    setStyleProperty(root, "--dream-skin-focus-x", focusXValue);
    setStyleProperty(root, "--dream-skin-focus-y", focusYValue);
    setStyleProperty(root, "--dream-skin-art-position", `${focusXValue} ${focusYValue}`);
    setStyleProperty(root, "--dream-art-position-x", String(Number(positionX.toFixed(4))));
    setStyleProperty(root, "--dream-art-position-y", String(Number(positionY.toFixed(4))));
    setStyleProperty(root, "--dream-art-zoom", String(Number(zoom.toFixed(4))));
    setStyleProperty(root, "--dream-art-framing-position", framingPosition);
    setStyleProperty(root, "--dream-art-background-size", backgroundSize);
    setStyleProperty(root, "--ds-bubble-opacity", String(Number(bubbleOpacity.toFixed(4))));
    setStyleProperty(root, "--ds-surface-opacity", String(Number(surfaceOpacity.toFixed(4))));
    setStyleProperty(root, "--ds-composer-opacity", String(Number(composerOpacity.toFixed(4))));
    setStyleProperty(root, "--ds-theme-image-focus-x", String(Number(focusX.toFixed(4))));
    setStyleProperty(root, "--ds-theme-image-focus-y", String(Number(focusY.toFixed(4))));
  };

  const updateVideoOpacity = (request) => {
    if (!request || typeof request !== "object" || Array.isArray(request)) return false;
    const fields = ["themeId", "opacityUpdateKey", "revision", "bubbleOpacity", "surfaceOpacity", "composerOpacity"];
    const keys = Object.keys(request);
    if (keys.length !== fields.length || keys.some((key) => !fields.includes(key))) return false;
    const state = window[STATE_KEY];
    const root = document.documentElement;
    if (window[DISABLED_KEY] || videoDisposed || videoFailure || !root || root.getAttribute("data-dream-skin") !== "active" ||
        state?.installToken !== installToken || state.mediaType !== "video" || artMediaType !== "video" ||
        !videoLayer || state.videoLayer !== videoLayer || videoLayer.error || state.videoError ||
        videoLayer.parentElement !== document.body || videoLayer.isConnected === false ||
        document.getElementById("codex-dream-skin-video") !== videoLayer ||
        typeof artUrl !== "string" || !artUrl.startsWith("blob:") || state.artUrl !== artUrl ||
        videoLayer.src !== artUrl || !(videoLayer.readyState >= 1) || !(videoLayer.videoWidth > 0 && videoLayer.videoHeight > 0) ||
        typeof request.themeId !== "string" || request.themeId !== (THEME.id || "custom") || request.themeId !== state.themeId ||
        !OPACITY_UPDATE_KEY || request.opacityUpdateKey !== OPACITY_UPDATE_KEY || state.opacityUpdateKey !== OPACITY_UPDATE_KEY ||
        typeof request.revision !== "string" || !/^[a-f0-9]{20}$/.test(request.revision) ||
        ![request.bubbleOpacity, request.surfaceOpacity, request.composerOpacity].every((value) =>
          typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1)) return false;

    // Persist the values used by later safety passes without touching video playback.
    setStyleProperty(root, "--ds-bubble-opacity", String(Number(request.bubbleOpacity.toFixed(4))));
    setStyleProperty(root, "--ds-surface-opacity", String(Number(request.surfaceOpacity.toFixed(4))));
    setStyleProperty(root, "--ds-composer-opacity", String(Number(request.composerOpacity.toFixed(4))));
    ART.bubbleOpacity = request.bubbleOpacity;
    ART.surfaceOpacity = request.surfaceOpacity;
    ART.composerOpacity = request.composerOpacity;
    surfaceOpacity = request.surfaceOpacity;
    composerOpacity = request.composerOpacity;
    state.revision = request.revision;
    return { applied: true, themeId: state.themeId, revision: state.revision };
  };

  const analyzeArt = () => new Promise((resolve) => {
    const startedAt = now();
    metrics.analysisRuns += 1;
    if (typeof window.Image !== "function" || !document?.createElement) {
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(null);
      return;
    }
    const image = new window.Image();
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (analysisTimer) clearTimeout(analysisTimer);
      analysisTimer = null;
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(value);
    };
    analysisTimer = setTimeout(() => finish(null), 6000);
    image.onerror = () => finish(null);
    image.onload = () => {
      try {
        const ratio = image.naturalWidth / image.naturalHeight;
        if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Invalid image dimensions");
        const maxDimension = 96;
        const width = Math.max(16, Math.round(ratio >= 1 ? maxDimension : maxDimension * ratio));
        const height = Math.max(16, Math.round(ratio >= 1 ? maxDimension / ratio : maxDimension));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext?.("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas is unavailable");
        context.drawImage(image, 0, 0, width, height);
        const data = context.getImageData(0, 0, width, height).data;
        const samples = new Array(width * height);
        const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
        let lightTotal = 0;
        let count = 0;

        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const offset = (y * width + x) * 4;
            if (data[offset + 3] < 32) continue;
            const rgb = { r: data[offset], g: data[offset + 1], b: data[offset + 2] };
            const light = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
            const hsl = rgbToHsl(rgb);
            samples[y * width + x] = { light, saturation: hsl.s };
            lightTotal += light;
            count += 1;
            if (hsl.s >= 0.16 && hsl.l >= 0.16 && hsl.l <= 0.86) {
              const bin = bins[Math.min(23, Math.floor(hsl.h / 15))];
              const weight = hsl.s * (1 - Math.abs(hsl.l - 0.52) * 0.85);
              bin.weight += weight;
              bin.r += rgb.r * weight;
              bin.g += rgb.g * weight;
              bin.b += rgb.b * weight;
            }
          }
        }
        if (!count) throw new Error("Image has no visible pixels");
        const brightness = lightTotal / count;
        const information = (start, end) => {
          let total = 0;
          let totalSquared = 0;
          let edges = 0;
          let edgeCount = 0;
          let pixels = 0;
          for (let y = 0; y < height; y += 1) {
            for (let x = start; x < end; x += 1) {
              const sample = samples[y * width + x];
              if (!sample) continue;
              total += sample.light;
              totalSquared += sample.light * sample.light;
              pixels += 1;
              const previous = x > start ? samples[y * width + x - 1] : null;
              const above = y > 0 ? samples[(y - 1) * width + x] : null;
              if (previous) { edges += Math.abs(sample.light - previous.light); edgeCount += 1; }
              if (above) { edges += Math.abs(sample.light - above.light); edgeCount += 1; }
            }
          }
          const mean = pixels ? total / pixels : 0;
          const variance = pixels ? Math.max(0, totalSquared / pixels - mean * mean) : 1;
          return Math.sqrt(variance) * 0.58 + (edgeCount ? edges / edgeCount : 1) * 0.42;
        };
        const zoneWidth = Math.max(1, Math.floor(width * 0.38));
        const leftInformation = information(0, zoneWidth);
        const rightInformation = information(width - zoneWidth, width);
        let safeArea = "center";
        if (leftInformation < rightInformation * 0.86) safeArea = "left";
        else if (rightInformation < leftInformation * 0.86) safeArea = "right";

        let saliencyTotal = 0;
        let saliencyX = 0;
        let saliencyY = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const sample = samples[y * width + x];
            if (!sample) continue;
            const previous = x > 0 ? samples[y * width + x - 1] : null;
            const above = y > 0 ? samples[(y - 1) * width + x] : null;
            const edge = (previous ? Math.abs(sample.light - previous.light) : 0) +
              (above ? Math.abs(sample.light - above.light) : 0);
            const weight = 0.01 + Math.abs(sample.light - brightness) * 0.48 +
              sample.saturation * 0.34 + edge * 0.28;
            saliencyTotal += weight;
            saliencyX += (x + 0.5) / width * weight;
            saliencyY += (y + 0.5) / height * weight;
          }
        }
        let focusX = saliencyTotal ? saliencyX / saliencyTotal : 0.5;
        let focusY = saliencyTotal ? saliencyY / saliencyTotal : 0.5;
        if (safeArea === "left") focusX = Math.max(0.64, focusX);
        if (safeArea === "right") focusX = Math.min(0.36, focusX);
        focusX = clamp(focusX, 0.12, 0.88);
        focusY = clamp(focusY, 0.18, 0.82);

        const accentBin = bins.reduce((best, candidate) => candidate.weight > best.weight ? candidate : best, bins[0]);
        const accentRgb = accentBin.weight > 0 ? {
          r: accentBin.r / accentBin.weight,
          g: accentBin.g / accentBin.weight,
          b: accentBin.b / accentBin.weight,
        } : null;
        const aspect = ratio >= 2.25 ? "ultrawide" : ratio >= 1.45 ? "wide"
          : ratio >= 1.08 ? "landscape" : ratio >= 0.9 ? "square" : "portrait";
        finish({
          width: image.naturalWidth,
          height: image.naturalHeight,
          ratio,
          wide: ratio >= 1.75,
          aspect,
          brightness,
          shell: brightness >= 0.58 ? "light" : "dark",
          safeArea,
          focusX,
          focusY,
          taskMode: ratio >= 2.25 ? "banner" : "ambient",
          accentRgb,
        });
      } catch {
        finish(null);
      }
    };
    image.src = artUrl;
  });

  const installStyle = () => {
    try {
      if (!("adoptedStyleSheets" in document) || typeof CSSStyleSheet !== "function") {
        throw new Error("Constructable stylesheets are unavailable");
      }
      const sheet = new CSSStyleSheet();
      if (typeof sheet.replaceSync !== "function") throw new Error("replaceSync is unavailable");
      sheet.replaceSync(cssText);
      const retained = [...document.adoptedStyleSheets]
        .filter((candidate) => !styleRegistry.has(candidate));
      document.adoptedStyleSheets = [...retained, sheet];
      styleRegistry.clear();
      styleRegistry.add(sheet);
      document.getElementById(STYLE_ID)?.remove();
      styleSheet = sheet;
      styleMode = "adopted";
      return;
    } catch {
      styleSheet = null;
    }

    styleNode = document.getElementById(STYLE_ID) || document.createElement("style");
    styleNode.id = STYLE_ID;
    styleNode.textContent = cssText;
    if (!styleNode.parentElement) (document.head || document.documentElement).appendChild(styleNode);
    styleMode = "style";
  };

  const ensureStyle = () => {
    if (styleMode === "adopted" && styleSheet) {
      const current = [...document.adoptedStyleSheets];
      if (!current.includes(styleSheet)) {
        document.adoptedStyleSheets = [...current, styleSheet];
        metrics.styleRepairs += 1;
      }
      return;
    }
    if (styleNode && document.getElementById(STYLE_ID) !== styleNode) {
      document.getElementById(STYLE_ID)?.remove();
      (document.head || document.documentElement).appendChild(styleNode);
      metrics.styleRepairs += 1;
    }
  };

  installStyle();

  const applyRootState = (root) => {
    metrics.rootPasses += 1;
    ensureStyle();
    const shell = resolvedShell();
    setAttribute(root, "data-dream-skin", "active");
    setAttribute(root, SHELL_ATTR, shell);
    setStyleProperty(root, "--dream-skin-art", artMediaType === "video" || !artUrl || (fileMediaSource && !window[STATE_KEY]?.imageReady) ? "none" : `url("${artUrl}")`);
    applyTheme(root, shell);
    applyArtMetadata(root);
    prepareFrostSource();
    return shell;
  };

  const selectorHit = (key) => {
    const selector = selectorByKey.get(key)?.selector;
    if (!selector) return false;
    if (queryCache?.has(selector)) return queryCache.get(selector).length > 0;
    try { return Boolean(document.querySelector(selector)); } catch { return false; }
  };

  const stableTestidHit = (testid) => {
    const selector = stableTestidSelector(testid);
    if (!selector) return false;
    try { return Boolean(document.querySelector(selector)); } catch { return false; }
  };

  const partNodes = new Set();
  const surfaceNodes = new Map();
  const transcriptClips = new Map();
  const floatingMasks = new Map();
  let floatingLayout = null;
  const composerBorderRestores = new Map();
  // A refresh observes one synchronous DOM snapshot. Share selector results
  // across fallback discovery, surface binding and scope checks, then discard
  // them before the next mutation; never retain detached route nodes.
  let queryCache = null;
  const queryAll = (selector) => {
    if (!selector) return [];
    const cacheable = queryCache && !/data-ds-|data-dream-/.test(selector);
    if (cacheable && queryCache.has(selector)) return queryCache.get(selector);
    try {
      const nodes = [...document.querySelectorAll(selector)];
      if (cacheable) queryCache.set(selector, nodes);
      return nodes;
    } catch { return []; }
  };
  const selectorNodes = (key) => queryAll(selectorByKey.get(key)?.selector);
  const floatingPopupNodes = () => {
    const owned = queryAll('[aria-expanded="true"][aria-controls], [aria-expanded="true"][aria-owns], [role="combobox"][aria-controls]')
      .filter(owner => owner.getAttribute("role") === "combobox" ||
        ["true", "menu", "listbox", "dialog", "tree", "grid"].includes(owner.getAttribute("aria-haspopup")) ||
        owner.closest?.('[data-ds-part="composer"], [data-codex-composer-root]'))
      .flatMap(owner => `${owner.getAttribute("aria-controls") || ""} ${owner.getAttribute("aria-owns") || ""}`
        .trim().split(/\s+/).filter(Boolean).map(id => document.getElementById(id)));
    return [...new Set([
      ...selectorNodes("overlay-menu"), ...selectorNodes("overlay-dialog"), ...selectorNodes("overlay-picker"),
      ...selectorNodes("overlay-question"),
      ...queryAll('[role="tooltip"], dialog[open], [data-radix-popper-content-wrapper] > *, [data-summary-panel-variant]'),
      ...queryAll('[popover]:popover-open'), ...owned,
    ].filter(node => node?.style && node.getAttribute?.("data-state") !== "closed" &&
      !node.hasAttribute?.("hidden") && node.getAttribute?.("aria-hidden") !== "true" &&
      node.checkVisibility?.({ checkVisibilityCSS: true }) !== false))];
  };
  const genericNodes = (selector) => queryAll(selector)
    .filter((node) => node && typeof node.setAttribute === "function");
  const neutralSurfaceNodes = () => typeof document.getElementsByClassName === "function"
    // Neutral surface classes are exact tokens. Use the browser's class index
    // instead of testing a long compound selector against the whole chat DOM.
    ? [...new Set(SURFACE_CLASSES.flatMap(name => [...document.getElementsByClassName(name)]))]
      .filter(node => /^(DIV|SECTION|ASIDE|MAIN|NAV|HEADER|FOOTER|FORM)$/.test(node.tagName))
    : genericNodes(NEUTRAL_SURFACE_SELECTOR);
  const genericInputNodes = () => genericNodes(
    'textarea, [contenteditable="true"], [role="textbox"]',
  ).filter((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]'));
  const resolvedMainNode = () => {
    const exact = selectorNodes("shell-main")[0];
    if (exact) return exact;
    for (const input of genericInputNodes()) {
      const main = input.closest?.('main, [role="main"]');
      if (main && typeof main.setAttribute === "function") return main;
    }
    return genericNodes('main, [role="main"]')
      .find((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]')) ?? null;
  };
  const fallbackMainNodes = () => selectorNodes("shell-main").length
    ? [] : [resolvedMainNode()].filter(Boolean);
  const fallbackSidebarNodes = () => {
    if (selectorNodes("left-panel").length) return [];
    const main = resolvedMainNode();
    const mainParent = main?.parentElement;
    if (!main || !mainParent) return [];
    const candidate = genericNodes('aside, nav[aria-label]')
      .filter((node) => !main.contains?.(node))
      .filter((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]'))
      .find((node) => node.parentElement === mainParent
        || node.parentElement?.parentElement === mainParent
        || node.parentElement === mainParent.parentElement);
    return candidate ? [candidate] : [];
  };
  const fallbackComposerNodes = () => selectorNodes("composer-chrome").length
    ? [] : (() => {
      const main = resolvedMainNode();
      for (const input of genericInputNodes()) {
        if (main && !main.contains?.(input)) continue;
        const layoutRoot = input.closest?.('[class*="_ComposerLayoutRoot_"]');
        if (layoutRoot && (!main || main.contains?.(layoutRoot))) return [layoutRoot];
        const semanticOwner = input.closest?.(
          '.composer-surface-chrome, [data-composer-surface-variant][data-composer-radius-variant], ' +
          '[class*="_ComposerLayoutRoot_"]',
        );
        if (semanticOwner && (!main || main.contains?.(semanticOwner))) return [semanticOwner];
        const ownerSelector =
          '[data-testid*="composer" i], [data-testid*="prompt" i], ' +
          '[class*="composer" i], [class*="prompt" i]';
        const nearest = input.closest?.(ownerSelector);
        if (!nearest || (main && !main.contains?.(nearest))) continue;
        let owner = nearest;
        for (let parent = nearest.parentElement; parent && parent !== main;
          parent = parent.parentElement) {
          if (parent.matches?.(ownerSelector)) owner = parent;
        }
        return [owner];
      }
      return [];
    })();
  const fallbackComposerToolbarNodes = (composerNodes) => {
    if (selectorNodes("composer-toolbar").length || !composerNodes.length) return [];
    return genericNodes(
      '[data-composer-footer-responsive], [class*="_ComposerLayoutFooter_"], [class*="_footer_"]',
    ).filter((node) => composerNodes.some((composer) =>
      composer !== node && composer.contains?.(node)));
  };
  const addPart = (desired, part, nodes) => {
    for (const node of nodes) {
      if (node && typeof node.setAttribute === "function" && !desired.has(node)) {
        desired.set(node, part);
      }
    }
  };
  const restoreComposerBorders = (node) => {
    const saved = composerBorderRestores.get(node);
    if (!saved) return;
    for (const [property, { value, priority }] of saved) {
      if (value) node.style.setProperty(property, value, priority);
      else node.style.removeProperty(property);
      metrics.styleWrites += 1;
    }
    composerBorderRestores.delete(node);
  };
  const refreshComposerBorders = (composerNodes) => {
    const desired = new Set(COMPOSER_BORDER_BRIDGES.length ? composerNodes : []);
    for (const node of composerBorderRestores.keys()) {
      if (!desired.has(node)) restoreComposerBorders(node);
    }
    for (const node of desired) {
      if (!node?.style || composerBorderRestores.has(node)) continue;
      const saved = new Map();
      for (const { property, variable } of COMPOSER_BORDER_BRIDGES) {
        saved.set(property, {
          value: node.style.getPropertyValue(property),
          priority: node.style.getPropertyPriority(property),
        });
        node.style.setProperty(property, `var(${variable})`, "important");
        metrics.styleWrites += 1;
      }
      composerBorderRestores.set(node, saved);
    }
  };
  const resolvedMessageNodes = () => selectorNodes("message").map((node) => {
    if (!node?.hasAttribute?.("data-local-conversation-user-anchor")) return node;
    // Current Codex user anchors span the conversation column. Prefer the
    // adaptive native bubble, while retaining the older anchor as a fallback.
    return node.querySelector?.(
      '[class*="max-w-"][class*="rounded-2xl"][class*="text-start"]',
    ) ?? node;
  });

  const restoreSurface = (node) => {
    const previous = surfaceNodes.get(node);
    if (previous === null) node.removeAttribute?.(SURFACE_ATTR);
    else if (previous !== undefined) node.setAttribute?.(SURFACE_ATTR, previous);
    surfaceNodes.delete(node);
  };
  const restoreTranscriptClip = (thread) => {
    const entry = transcriptClips.get(thread);
    if (!entry) return;
    entry.disposed = true;
    thread.removeEventListener("scroll", entry.scroll);
    entry.observer?.disconnect();
    if (entry.frame !== null) {
      if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(entry.frame);
      else clearTimeout(entry.frame);
    }
    if (entry.previous.value) entry.content.style.setProperty("clip-path", entry.previous.value, entry.previous.priority);
    else entry.content.style.removeProperty("clip-path");
    transcriptClips.delete(thread);
  };
  const refreshTranscriptClips = (composerNodes) => {
    const desired = new Set();
    for (const composer of composerNodes) {
      if (composer.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) continue;
      const thread = composer.closest?.('.thread-scroll-container, [data-ds-part="thread"]');
      // Prefer the semantic transcript anchor: newer builds changed CSS-module
      // names from _transcriptContent_hash to transcriptContent-hash.
      const content = thread?.querySelector?.('[data-thread-user-message-navigation-content]') ||
        thread?.querySelector?.('[data-transcript-content], [class*="_transcriptContent_"], [class*="transcriptContent-"]');
      if (!content?.style || content.contains?.(composer) ||
          typeof content.getBoundingClientRect !== "function" || typeof thread.addEventListener !== "function") continue;
      desired.add(thread);
      let entry = transcriptClips.get(thread);
      if (entry && (entry.content !== content || entry.composer !== composer)) {
        restoreTranscriptClip(thread); entry = null;
      }
      if (!entry) {
        entry = { content, composer, frame: null, measure: true, disposed: false, geometry: null,
          previous: { value: content.style.getPropertyValue("clip-path"), priority: content.style.getPropertyPriority("clip-path") } };
        const update = () => {
          entry.frame = null;
          if (entry.disposed) return;
          if (entry.measure || !entry.geometry) {
            const box = content.getBoundingClientRect(), input = composer.getBoundingClientRect();
            metrics.layoutReads += 2;
            if (input.height <= 0) return;
            entry.geometry = { available: input.top - 6 - box.top - thread.scrollTop };
            entry.measure = false;
          }
          const visibleExtent = Math.max(0, entry.geometry.available + thread.scrollTop);
          // Native tables and other wide blocks intentionally escape the prose
          // column. CSS resolves the changing transcript height itself; streaming
          // must not measure content or rewrite its clip for every new line.
          const clip = `inset(0px -100vw max(0px, calc(100% - ${Number(visibleExtent.toFixed(3))}px)) -100vw)`;
          if (content.style.getPropertyValue("clip-path") !== clip) {
            content.style.setProperty("clip-path", clip, "important");
            metrics.styleWrites += 1;
            metrics.transcriptClipUpdates = (metrics.transcriptClipUpdates || 0) + 1;
          }
        };
        const schedule = (measure = false) => {
          entry.measure ||= measure;
          if (entry.disposed || entry.frame !== null) return;
          entry.frame = typeof window.requestAnimationFrame === "function"
            ? window.requestAnimationFrame(update) : setTimeout(update, 16);
        };
        entry.scroll = () => schedule();
        entry.refresh = () => schedule(true);
        thread.addEventListener("scroll", entry.scroll, { passive: true });
        if (typeof ResizeObserver === "function") {
          entry.observer = new ResizeObserver(entry.refresh);
          for (const node of [thread, composer]) entry.observer.observe(node);
        }
        transcriptClips.set(thread, entry);
        entry.refresh();
      }
    }
    for (const thread of transcriptClips.keys()) if (!desired.has(thread)) restoreTranscriptClip(thread);
  };
  const FLOATING_MASK_PROPERTIES = ["mask-image", "mask-position", "mask-size", "mask-repeat", "mask-composite", "mask-mode", "mask-clip"];
  const restoreFloatingMask = (node) => {
    const saved = floatingMasks.get(node);
    if (!saved) return;
    for (const [property, previous] of saved.properties) {
      if (previous.value) node.style.setProperty(property, previous.value, previous.priority);
      else node.style.removeProperty(property);
    }
    if (saved.marker === null) node.removeAttribute("data-ds-underlay-mask");
    else node.setAttribute("data-ds-underlay-mask", saved.marker);
    floatingMasks.delete(node);
  };
  const resetFloatingMasks = () => {
    if (floatingLayout) {
      floatingLayout.disposed = true;
      floatingLayout.resize?.disconnect();
      floatingLayout.position?.disconnect();
      window.removeEventListener?.("resize", floatingLayout.schedule);
      document.removeEventListener?.("scroll", floatingLayout.schedule, true);
      if (floatingLayout.frame !== null) {
        if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(floatingLayout.frame);
        else clearTimeout(floatingLayout.frame);
      }
    }
    floatingLayout = null;
    for (const node of floatingMasks.keys()) restoreFloatingMask(node);
  };
  const restoreFrostPanel = node => {
    const entry = frostPanels.get(node);
    if (!entry) return;
    entry.disposed = true;
    entry.resize?.disconnect(); entry.position?.disconnect();
    node.removeEventListener?.("transitionend", entry.schedule);
    node.removeEventListener?.("animationend", entry.schedule);
    pendingFrostPanels.delete(node);
    if (!pendingFrostPanels.size && frostFrame !== null) {
      if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(frostFrame);
      else clearTimeout(frostFrame);
      frostFrame = null;
    }
    if (entry.marker === null) node.removeAttribute(FROST_ATTR); else node.setAttribute(FROST_ATTR, entry.marker);
    for (const [property, saved] of entry.properties) {
      if (saved.value) node.style.setProperty(property, saved.value, saved.priority); else node.style.removeProperty(property);
    }
    frostPanels.delete(node);
  };
  const pendingFrostPanels = new Set();
  let frostFrame = null;
  const updateFrostPositions = () => {
    frostFrame = null;
    const boxes = [];
    for (const node of pendingFrostPanels) {
      const entry = frostPanels.get(node);
      if (!entry || entry.disposed) continue;
      boxes.push({ node, entry, box: node.getBoundingClientRect?.() });
      metrics.layoutReads += 1;
    }
    pendingFrostPanels.clear();
    // Finish every geometry read before changing any panel's CSS variables.
    for (const { node, entry, box } of boxes) {
      if (!box) continue;
      for (const [property, value] of [["--ds-frost-x", -box.left], ["--ds-frost-y", -box.top]]) {
        const px = `${Number(value.toFixed(3))}px`;
        if (node.style.getPropertyValue(property) !== px) {
          node.style.setProperty(property, px); metrics.styleWrites += 1;
        }
      }
      entry.lastStyle = node.getAttribute("style");
    }
  };
  const refreshFrostPanels = (nodes) => {
    for (const node of frostPanels.keys()) if (!nodes.has(node)) restoreFrostPanel(node);
    for (const node of nodes) {
      if (frostPanels.has(node)) continue;
      const entry = { marker: node.getAttribute(FROST_ATTR), disposed: false, lastStyle: null,
        properties: new Map(["--ds-frost-x", "--ds-frost-y"].map(property => [property, {
          value: node.style.getPropertyValue(property), priority: node.style.getPropertyPriority(property),
        }])) };
      entry.schedule = () => {
        if (entry.disposed) return;
        pendingFrostPanels.add(node);
        if (frostFrame !== null) return;
        frostFrame = typeof window.requestAnimationFrame === "function" ? window.requestAnimationFrame(updateFrostPositions) : setTimeout(updateFrostPositions, 16);
      };
      if (typeof ResizeObserver === "function") {
        entry.resize = new ResizeObserver(entry.schedule);
        entry.resize.observe(node);
        if (node.parentElement) entry.resize.observe(node.parentElement);
      }
      if (typeof MutationObserver === "function") {
        entry.position = new MutationObserver(records => {
          if (records.length && records.every(record => record.target === node && record.attributeName === "style") &&
              node.getAttribute("style") === entry.lastStyle) return;
          entry.schedule();
        });
        for (const target of [node, node.parentElement].filter(Boolean)) entry.position.observe(target,
          { attributes: true, attributeFilter: ["style", "class", "data-state"] });
      }
      node.addEventListener?.("transitionend", entry.schedule);
      node.addEventListener?.("animationend", entry.schedule);
      frostPanels.set(node, entry);
      node.setAttribute(FROST_ATTR, "true");
      entry.schedule();
    }
  };
  const refreshFloatingMasks = (parts, popups) => {
    popups = popups.filter(node => !frostPanels.has(node));
    // Cached panels already occlude text. Avoid layout-dependent visibility
    // checks on every shell root when the legacy mask path has no work.
    if (!popups.length) { if (floatingLayout) resetFloatingMasks(); return; }
    const visible = node => node.getAttribute?.("data-state") !== "closed" &&
      node.checkVisibility?.({ checkVisibilityCSS: true }) !== false;
    const roots = [...parts].filter(([, part]) => ["sidebar", "main", "home"].includes(part))
      .map(([node]) => node).filter(visible);
    if (!roots.length) { if (floatingLayout) resetFloatingMasks(); return; }
    if (floatingLayout && ["popups", "roots"].every(key => {
      const next = key === "popups" ? popups : roots;
      return next.length === floatingLayout[key].length && next.every((node, index) => node === floatingLayout[key][index]);
    })) return;
    resetFloatingMasks();
    const entry = floatingLayout = { popups, roots, frame: null, disposed: false };
    const update = () => {
      entry.frame = null;
      if (entry.disposed) return;
      const rect = node => { metrics.layoutReads += 1; return node.getBoundingClientRect?.(); };
      const boxes = popups.filter(visible).map(node => ({ node, box: rect(node) }))
        .filter(({ box }) => box?.width > 0 && box.height > 0);
      const desired = new Map();
      const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const visit = (node, overlays) => {
        if (!node?.style || boxes.some(item => item.node === node || item.node.contains?.(node))) return;
        // Never mask a floating panel's ancestor: partition its sibling branches
        // so the panel, its labels and its controls stay intact.
        const containsPopup = boxes.some(item => node.contains?.(item.node));
        const box = rect(node);
        const nativeMask = !floatingMasks.has(node) && typeof getComputedStyle === "function"
          ? getComputedStyle(node).maskImage : "none";
        if (containsPopup || !box?.width || !box.height || (nativeMask && nativeMask !== "none")) {
          for (const child of node.children || []) visit(child, overlays);
          return;
        }
        const holes = overlays.map(item => item.box).filter(other => intersects(box, other));
        if (!holes.length) return;
        const px = value => `${Number(value.toFixed(3))}px`;
        const values = {
          "mask-image": Array(holes.length + 1).fill("linear-gradient(#000, #000)").join(", "),
          // Native tables can overflow the prose border box. Preserve that
          // paint outside popup holes instead of introducing another width cap.
          "mask-position": ["-100vw -100vh", ...holes.map(hole => `${px(hole.left - box.left)} ${px(hole.top - box.top)}`)].join(", "),
          "mask-size": ["calc(100% + 200vw) calc(100% + 200vh)", ...holes.map(hole => `${px(hole.width)} ${px(hole.height)}`)].join(", "),
          "mask-repeat": "no-repeat", "mask-mode": "alpha",
          "mask-clip": "no-clip",
          // Add the hole layers first, then subtract their union from the full
          // mask. Overlapping panels must not reveal the content twice.
          "mask-composite": ["subtract", ...holes.map(() => "add")].join(", "),
        };
        desired.set(node, values);
      };
      for (const root of roots) {
        const box = rect(root);
        const overlays = box?.width ? boxes.filter(item => intersects(box, item.box)) : [];
        // Keep wallpaper/pseudo-element paint on the shell itself untouched.
        if (overlays.length) for (const child of root.children || []) visit(child, overlays);
      }
      // Finish every geometry/style read before changing masks. Interleaving
      // writes with the next branch's read forced repeated style resolution.
      for (const node of floatingMasks.keys()) if (!desired.has(node)) restoreFloatingMask(node);
      for (const [node, values] of desired) {
        if (!floatingMasks.has(node)) floatingMasks.set(node, {
          marker: node.getAttribute("data-ds-underlay-mask"),
          properties: new Map(FLOATING_MASK_PROPERTIES.map(property => [property, {
            value: node.style.getPropertyValue(property), priority: node.style.getPropertyPriority(property),
          }])),
        });
        for (const [property, value] of Object.entries(values)) if (node.style.getPropertyValue(property) !== value) {
          node.style.setProperty(property, value, "important"); metrics.styleWrites += 1;
        }
        if (node.getAttribute("data-ds-underlay-mask") !== "true") node.setAttribute("data-ds-underlay-mask", "true");
      }
      metrics.floatingMaskPasses = (metrics.floatingMaskPasses || 0) + 1;
    };
    entry.schedule = () => {
      if (entry.disposed || entry.frame !== null) return;
      entry.frame = typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(update) : setTimeout(update, 16);
    };
    if (typeof ResizeObserver === "function") {
      entry.resize = new ResizeObserver(entry.schedule);
      for (const node of [...popups, ...roots]) entry.resize.observe(node);
    }
    if (typeof MutationObserver === "function") {
      entry.position = new MutationObserver(entry.schedule);
      for (const node of new Set(popups.flatMap(node => [node, node.parentElement]).filter(Boolean))) {
        entry.position.observe(node, { attributes: true, attributeFilter: ["style", "class", "data-state"] });
      }
    }
    window.addEventListener?.("resize", entry.schedule);
    // Inline composer pickers can share a scroll container with the transcript.
    // Their underlay moves even when the picker itself stays fixed in place.
    document.addEventListener?.("scroll", entry.schedule, true);
    entry.schedule();
  };
  const composerDecorationNodes = (composerNodes) => {
    const decorations = new Set();
    const visited = new Set();
    if (typeof getComputedStyle !== "function") return decorations;
    const protectedContent = PROTECTED_SURFACE_CONTENT +
      ', [tabindex], a[href], [role]:not([role="none"]):not([role="presentation"])';
    const floatingSurface = '[role="dialog"], [role="menu"], [role="tooltip"], ' +
      '[aria-modal="true"], [data-radix-popper-content-wrapper]';
    for (const composer of composerNodes) {
      // Work keeps inactive chat mains mounted. Resolve the input's own main
      // rather than the first (possibly hidden) main in the document.
      const main = composer.closest?.('main, [role="main"]') || resolvedMainNode();
      if (!main?.contains?.(composer) || composer.closest?.(floatingSurface)) continue;
      // Follow the input's outside branch. A sibling may hold both transcript
      // content and a separate hidden fade: inspect hidden descendants without
      // treating the content container itself as decorative paint.
      for (let branch = composer, parent = branch.parentElement;
        parent && parent !== main; branch = parent, parent = parent.parentElement) {
        if (parent.closest?.(floatingSurface)) break;
        for (const sibling of parent.children ?? []) {
          if (sibling === branch) continue;
          const emptyBranch = !sibling.textContent?.trim() &&
            !sibling.matches?.(protectedContent) && !sibling.querySelector?.(protectedContent);
          const paintNodes = emptyBranch ? [
            sibling,
            ...Array.from(sibling.querySelectorAll?.('div, section, [aria-hidden="true"]') ?? []),
          ] : Array.from(sibling.querySelectorAll?.('[aria-hidden="true"]') ?? []);
          for (const node of paintNodes) {
            // A hidden fade can be reached through several ancestor siblings.
            // Inspect its content and computed style once per refresh.
            if (visited.has(node)) continue;
            visited.add(node);
            if (node.textContent?.trim() || node.matches?.(protectedContent) ||
              node.querySelector?.(protectedContent) || node.closest?.(PROTECTED_SURFACE_CONTENT) ||
              node.closest?.(floatingSurface)) continue;
            metrics.layoutReads += 1;
            const style = getComputedStyle(node);
            // Older decorations have no aria-hidden. An empty positioned layer
            // with no pointer/focus targets is equally safe to clear.
            if (style.pointerEvents === "none" && (decorations.has(node.parentElement) ||
              node.getAttribute?.("aria-hidden") === "true" ||
              ["absolute", "fixed", "sticky"].includes(style.position))) decorations.add(node);
          }
        }
        // Include siblings of the footer (older fade placement), then stop at
        // the conversation boundary instead of walking into unrelated panes.
        if (parent.matches?.('[data-ds-part="thread"], .thread-scroll-container')) break;
      }
    }
    return decorations;
  };
  const refreshSurfaces = (parts, composerNodes, floatingNodes) => {
    const shellParts = new Set(["root", "main", "home", "thread", "header"]);
    const sceneNodes = [...parts].filter(([, part]) => part === "main" || part === "home")
      .map(([node]) => node);
    const decorativeNodes = composerDecorationNodes(composerNodes);
    const outerFloating = new Set(floatingNodes.filter(node => !floatingNodes.some(other => other !== node && other.contains?.(node))));
    const candidates = new Set([
      ...neutralSurfaceNodes(), ...genericNodes(SURFACE_BOUNDARIES),
      ...decorativeNodes,
      ...floatingNodes,
      ...composerNodes, ...selectorNodes("home-utility"),
      ...[...parts].filter(([, part]) => part === "sidebar").map(([node]) => node),
    ].filter((node) => !shellParts.has(parts.get(node)) &&
      !node.closest?.(PROTECTED_SURFACE_CONTENT)));
    // A generic bg-surface wrapper around the entire app must not become an
    // extra panel or cause every independent panel beneath it to lose its tint.
    const sceneWrappers = new Set([...candidates]
      .filter((node) => sceneNodes.some((scene) => node.contains?.(scene))));

    for (const node of surfaceNodes.keys()) {
      if (!candidates.has(node)) restoreSurface(node);
    }
    const desiredFrost = new Set();
    for (const node of candidates) {
      // Portaled and inline floating surfaces both need their own paint even
      // when their logical parent belongs to an existing panel.
      const floating = outerFloating.has(node) || node.matches?.('[role="dialog"], [role="menu"], [role="tooltip"]') ||
        node.parentElement?.hasAttribute?.('data-radix-popper-content-wrapper') ||
        node.classList?.contains('sticky') || node.classList?.contains('fixed');
      let nested = false;
      if (!floating && !decorativeNodes.has(node) && parts.get(node) !== "composer") {
        for (let parent = node.parentElement; parent; parent = parent.parentElement) {
          if (candidates.has(parent) && !sceneWrappers.has(parent) &&
            !decorativeNodes.has(parent)) { nested = true; break; }
        }
      }
      if (!surfaceNodes.has(node)) surfaceNodes.set(node, node.getAttribute(SURFACE_ATTR));
      // The sidebar is structural chrome, not an adjustable floating panel.
      // Keep it in the candidate tree so neutral navigation descendants clear
      // their native paint; actual menus/dialogs inside it remain independent.
      const explicitPopup = floatingNodes.includes(node);
      const structuralMain = node.tagName === "MAIN" && !explicitPopup;
      const value = parts.get(node) === "composer" ? "panel"
        : structuralMain ? "clear"
        : decorativeNodes.has(node) ? "clear"
          : parts.get(node) === "sidebar" ? "shell"
            : nested || sceneWrappers.has(node) ? "clear" : "panel";
      if (node.getAttribute(SURFACE_ATTR) !== value) node.setAttribute(SURFACE_ATTR, value);
      // The regular composer stays transparent. Explicit question/menu roots
      // inside it are independent panels and may use the cached wallpaper.
      const inputBranch = composerNodes.some(composer => node === composer || node.contains?.(composer) || composer.contains?.(node));
      if (frostCache.supported && value === "panel" && (!inputBranch || explicitPopup)) desiredFrost.add(node);
    }
    refreshFrostPanels(desiredFrost);
  };

  const refreshParts = () => {
    metrics.partPasses += 1;
    const desired = new Map();
    addPart(desired, "root", [document.documentElement]);
    addPart(desired, "sidebar", [...selectorNodes("left-panel"), ...fallbackSidebarNodes()]);
    addPart(desired, "header", selectorNodes("header-tint"));
    // Route-specific parts win when a generic shell collapses home and main
    // onto the same element.
    addPart(desired, "home", selectorNodes("home-route"));
    addPart(desired, "main", [...selectorNodes("shell-main"), ...fallbackMainNodes()]);
    addPart(desired, "project-list", selectorNodes("project-selector"));
    addPart(desired, "thread", selectorNodes("thread-surface"));
    addPart(desired, "message", resolvedMessageNodes());
    const composerNodes = [...selectorNodes("composer-chrome"), ...fallbackComposerNodes()];
    addPart(desired, "composer", composerNodes);
    addPart(desired, "composer-toolbar", [
      ...selectorNodes("composer-toolbar"), ...fallbackComposerToolbarNodes(composerNodes),
    ]);
    addPart(desired, "dialog", selectorNodes("overlay-dialog"));
    const homeHero = selectorNodes("game-source")[0] ??
      selectorNodes("home-icon")[0]?.parentElement;
    addPart(desired, "home-hero", homeHero ? [homeHero] : []);

    for (const node of partNodes) {
      if (!desired.has(node)) {
        node.removeAttribute?.(PART_ATTR);
        metrics.partWrites += 1;
      }
    }
    partNodes.clear();
    for (const [node, part] of desired) {
      if (node.getAttribute?.(PART_ATTR) !== part) {
        node.setAttribute(PART_ATTR, part);
        metrics.partWrites += 1;
      }
      partNodes.add(node);
    }
    refreshComposerBorders(composerNodes);
    const floatingNodes = floatingPopupNodes();
    refreshSurfaces(desired, composerNodes, floatingNodes);
    refreshTranscriptClips(composerNodes);
    refreshFloatingMasks(desired, floatingNodes);
  };

  const removeParts = () => {
    for (const node of [...surfaceNodes.keys()]) restoreSurface(node);
    for (const node of [...composerBorderRestores.keys()]) restoreComposerBorders(node);
    for (const node of partNodes) node.removeAttribute?.(PART_ATTR);
    partNodes.clear();
    for (const node of queryAll(`[${PART_ATTR}]`)) node.removeAttribute?.(PART_ATTR);
  };

  const scopeMatches = (scope, baseState, overlay) => {
    const active = new Set([baseState]);
    if (baseState !== "settings") active.add("all");
    if (overlay) active.add("overlay");
    const tokens = String(scope || "all").toLowerCase().match(/[a-z]+/g) || ["all"];
    return tokens.some((token) => token !== "config" && active.has(token));
  };

  const detectScope = () => {
    const overlay = selectorHit("overlay-menu") || selectorHit("overlay-dialog") || selectorHit("overlay-picker") || selectorHit("overlay-question") ||
      selectorHit("overlay-popper");
    let baseState = "thread";
    if (selectorHit("settings-panel") || selectorHit("appearance-radio") ||
      stableTestidHit("theme-preview")) baseState = "settings";
    else if (selectorHit("home-icon") || selectorHit("home-route")) baseState = "home";
    else if (!selectorHit("shell-main") && !document.querySelector('main, [role="main"]')) baseState = "settings";
    const missingL1 = SELECTOR_CONTRACT.selectors
      .filter((entry) => entry.tier === "L1" && entry.required &&
        scopeMatches(entry.scope, baseState, overlay) && !selectorHit(entry.key))
      .map((entry) => entry.key);
    return {
      state: overlay ? "overlay" : baseState,
      baseState,
      overlay,
      // Settings replaces (or partially replaces) the app shell on macOS and
      // can retain a shell on Windows.  It is therefore always an L0 scope;
      // never treat the absence of the home/thread L1 anchors as a failure.
      level: baseState === "settings" || missingL1.length ? "L0" : "L1",
      missingL1,
    };
  };

  const refreshScope = () => {
    metrics.routePasses += 1;
    const scope = detectScope();
    const state = window[STATE_KEY];
    if (state?.installToken === installToken) {
      state.scope = scope;
      setAttribute(document.documentElement, "data-dream-frost-hidden",
        document.documentElement.getAttribute("data-dream-task-mode") === "off" && scope.baseState === "thread" ? "true" : "false");
      syncVideoPlayback();
    }
    return scope;
  };

  const ensure = ({ root: rootPass = true, scope: scopePass = false, parts: partPass = false } = {}) => {
    if (window[DISABLED_KEY]) return;
    const root = document.documentElement;
    if (!root) return;
    metrics.ensureCalls += 1;
    if (rootPass) {
      applyRootState(root);
      ensureMediaLayer();
    }
    queryCache = new Map();
    try {
      if (partPass) {
        const started = now();
        refreshParts();
        const elapsed = now() - started;
        metrics.partPassMs = (metrics.partPassMs || 0) + elapsed;
        metrics.maxPartPassMs = Math.max(metrics.maxPartPassMs || 0, elapsed);
      }
      if (scopePass) refreshScope();
    } finally { queryCache = null; }
  };

  const cleanup = () => {
    const state = window[STATE_KEY];
    if (state?.installToken !== installToken) return false;
    window[DISABLED_KEY] = true;
    const root = document.documentElement;
    for (const name of ROOT_ATTRS) root?.removeAttribute(name);
    for (const attribute of [...(root?.attributes || [])]) {
      if (attribute.name.startsWith("data-dream-")) root.removeAttribute(attribute.name);
    }
    for (const name of THEME_VARIABLES) root?.style.removeProperty(name);
    for (const property of [...(root?.style || [])]) {
      if (property.startsWith("--dream-") || property.startsWith("--ds-")) {
        root.style.removeProperty(property);
      }
    }
    removeParts();
    resetFloatingMasks();
    for (const node of frostPanels.keys()) restoreFrostPanel(node);
    if (frostJob !== null) {
      if (frostJobIsIdle) window.cancelIdleCallback?.(frostJob); else clearTimeout(frostJob);
    }
    videoLayer?.removeEventListener?.("loadeddata", queueFrostCapture);
    window.removeEventListener?.("resize", frostResize);
    document.removeEventListener?.("scroll", frostScroll, true);
    if (frostImage) { frostImage.onload = null; frostImage.onerror = null; frostImage.src = ""; frostImage = null; }
    for (const thread of transcriptClips.keys()) restoreTranscriptClip(thread);
    state?.rootObserver?.disconnect();
    state?.partObserver?.disconnect();
    if (bodyReadyHandler && typeof document.removeEventListener === "function") {
      document.removeEventListener("DOMContentLoaded", bodyReadyHandler);
    }
    if (state?.timer) clearInterval(state.timer);
    if (state?.scheduler?.timeout) clearTimeout(state.scheduler.timeout);
    if (state?.scheduler?.idle != null) window.cancelIdleCallback?.(state.scheduler.idle);
    if (analysisTimer) clearTimeout(analysisTimer);
    if (state?.mediaHandler && state?.mediaQuery) {
      try { state.mediaQuery.removeEventListener("change", state.mediaHandler); } catch {}
    }
    if (state?.motionHandler && state?.motionQuery) {
      try { state.motionQuery.removeEventListener("change", state.motionHandler); } catch {}
    }
    if (state?.visibilityHandler && typeof document.removeEventListener === "function") {
      document.removeEventListener("visibilitychange", state.visibilityHandler);
    }
    if (state?.videoErrorHandler && state?.videoLayer) {
      state.videoLayer.removeEventListener?.("error", state.videoErrorHandler);
    }
    if (state?.navigationHandler && state?.navigation) {
      try { state.navigation.removeEventListener("navigate", state.navigationHandler); } catch {}
    }
    if (styleSheet) {
      try {
        document.adoptedStyleSheets = [...document.adoptedStyleSheets]
          .filter((candidate) => candidate !== styleSheet);
      } catch {}
      styleRegistry.delete(styleSheet);
    }
    styleNode?.remove();
    if (document.getElementById(STYLE_ID) === styleNode) document.getElementById(STYLE_ID)?.remove();
    if (styleRegistry.size === 0) delete window[STYLE_REGISTRY_KEY];
    videoDisposed = true;
    if (imageProbe) { imageProbe.onload = null; imageProbe.onerror = null; imageProbe.src = ""; imageProbe = null; }
    state?.videoLayer?.pause?.();
    state?.videoLayer?.removeAttribute?.("src");
    state?.videoLayer?.load?.();
    state?.videoLayer?.remove?.();
    state?.mediaFileInput?.remove?.();
    if (state?.artUrl && state.artUrlOwned) URL.revokeObjectURL(state.artUrl);
    delete window[STATE_KEY];
    return true;
  };

  const scheduler = { timeout: null, idle: null, root: false, scope: false, parts: false, urgent: false };
  const popupMutationSelector = ["overlay-menu", "overlay-dialog", "overlay-picker", "overlay-question", "overlay-popper"]
    .map(key => selectorByKey.get(key)?.selector).filter(Boolean).join(",") + ",[data-summary-panel-variant]";
  const popupMutation = (mutation) => {
    if (mutation.attributeName === "data-codex-composer-request-navigation") return true;
    const nodes = mutation.type === "childList"
      ? [...(mutation.addedNodes || []), ...(mutation.removedNodes || [])] : [mutation.target];
    return nodes.some(node => node?.nodeType === 1 &&
      (node.matches?.(popupMutationSelector) || mutation.type === "childList" && node.querySelector?.(popupMutationSelector)));
  };
  const contentMutationSelector = '[data-ds-part="message"], pre, code, textarea, [contenteditable="true"]';
  const contentOnlyMutation = (mutation) => {
    if (mutation.type === "attributes" && ["aria-expanded", "aria-controls", "aria-owns", "hidden", "popover", "data-state", "data-codex-composer-request-navigation"].includes(mutation.attributeName)) return false;
    const target = mutation.target;
    const element = target?.nodeType === 1 ? target : target?.parentElement;
    const content = element?.closest?.(contentMutationSelector);
    // Changes to a message/editor boundary itself may replace semantic parts.
    // Keep them observable; only changes inside existing content are skipped.
    if (!content || (mutation.type === "attributes" && target === content)) return false;
    // New elements can introduce code/tool panels that need surface binding.
    if (mutation.type === "childList") {
      return [...mutation.addedNodes, ...mutation.removedNodes].every(node => node.nodeType === 3);
    }
    return mutation.type === "characterData" || mutation.type === "attributes";
  };
  const cosmeticClassMutation = (mutation) => {
    if (mutation.type !== "attributes" || mutation.attributeName !== "class" ||
        typeof mutation.oldValue !== "string" || mutation.target?.tagName !== "SPAN") return false;
    const before = new Set(mutation.oldValue.split(/\s+/).filter(Boolean));
    const after = new Set((mutation.target.getAttribute("class") || "").split(/\s+/).filter(Boolean));
    const changed = [...before].filter(token => !after.has(token))
      .concat([...after].filter(token => !before.has(token)));
    // Observed Codex thinking-label animation. Ignore only its active flag;
    // any simultaneous layout/semantic class change retains the full refresh.
    return changed.length > 0 && changed.every(token => /^_?cadencedShimmerActive(?:_|-)/.test(token));
  };
  const flushScheduledEnsure = () => {
    if (scheduler.timeout) clearTimeout(scheduler.timeout);
    scheduler.timeout = null;
    if (scheduler.idle !== null) window.cancelIdleCallback?.(scheduler.idle);
    scheduler.idle = null;
    const pending = { root: scheduler.root, scope: !document.hidden && scheduler.scope, parts: !document.hidden && scheduler.parts };
    scheduler.root = false;
    if (!document.hidden) {
      scheduler.scope = false;
      scheduler.parts = false;
      scheduler.urgent = false;
    }
    if (pending.root || pending.scope || pending.parts) ensure(pending);
  };
  const runScheduledEnsure = () => {
    scheduler.timeout = null;
    // Let native route/tab interaction paint first. Visible popup masks and
    // appearance changes stay urgent; only general skin discovery is deferred.
    if (!document.hidden && scheduler.parts && !scheduler.root && !scheduler.urgent &&
        typeof window.requestIdleCallback === "function") {
      scheduler.idle = window.requestIdleCallback(() => {
        scheduler.idle = null;
        flushScheduledEnsure();
      }, { timeout: 120 });
      metrics.deferredPartPasses = (metrics.deferredPartPasses || 0) + 1;
    } else flushScheduledEnsure();
  };
  const scheduleEnsure = ({ root = false, scope = false, parts = false, urgent = false } = {}, delay = 64) => {
    scheduler.root ||= root;
    scheduler.scope ||= scope;
    scheduler.parts ||= parts;
    scheduler.urgent ||= urgent;
    if (document.hidden && !scheduler.root) return;
    if (scheduler.idle !== null && (root || urgent)) {
      window.cancelIdleCallback?.(scheduler.idle);
      scheduler.idle = null;
    }
    if (scheduler.timeout || scheduler.idle !== null) return;
    scheduler.timeout = setTimeout(runScheduledEnsure, delay);
  };
  if (typeof MutationObserver === "function") {
    rootObserver = new MutationObserver(() => scheduleEnsure({ root: true }));
    // SPA route changes are observable as DOM mutations even when Chromium's
    // Navigation API emits no event. Keep verification scope and public parts
    // derived from the same post-mutation tree.
    partObserver = new MutationObserver((mutations) => {
      metrics.mutationBatches = (metrics.mutationBatches || 0) + 1;
      // Streaming Markdown and typing do not change the surrounding skin.
      // Unknown targets and mixed structural batches always take the full path.
      let contentOnly = mutations.length > 0, cosmeticOnly = contentOnly, urgent = false;
      for (const mutation of mutations) {
        if (contentOnlyMutation(mutation)) continue;
        contentOnly = false;
        if (cosmeticClassMutation(mutation)) continue;
        cosmeticOnly = false;
        urgent ||= popupMutation(mutation);
      }
      if (contentOnly) {
        metrics.contentBatchesSkipped = (metrics.contentBatchesSkipped || 0) + 1;
        return;
      }
      if (cosmeticOnly) {
        metrics.cosmeticBatchesSkipped = (metrics.cosmeticBatchesSkipped || 0) + 1;
        return;
      }
      scheduleEnsure({ scope: true, parts: true, urgent }, 80);
    });
  }

  let mediaQuery = null;
  let mediaHandler = null;
  try {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaHandler = () => scheduleEnsure({ root: true });
  } catch {}
  if (videoLayer) {
    try {
      motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      motionHandler = syncVideoPlayback;
    } catch {}
  }
  visibilityHandler = () => {
    syncVideoPlayback();
    if (!document.hidden) prepareFrostSource();
    if (!document.hidden && (scheduler.parts || scheduler.scope)) scheduleEnsure({ urgent: true }, 0);
  };

  const navigationApi = window.navigation && typeof window.navigation.addEventListener === "function"
    ? window.navigation : null;
  const navigationHandler = navigationApi ? () => {
    metrics.navigationEvents += 1;
    scheduleEnsure({ scope: true, parts: true }, 180);
  } : null;

  window[STATE_KEY] = {
    ensure,
    cleanup,
    rootObserver,
    partObserver,
    timer: null,
    scheduler,
    mediaQuery,
    mediaHandler,
    motionQuery,
    motionHandler,
    visibilityHandler,
    navigation: navigationApi,
    navigationHandler,
    artUrl,
    artUrlOwned,
    bindMediaFile,
    updateVideoOpacity,
    opacityUpdateKey: OPACITY_UPDATE_KEY,
    mediaType: artMediaType,
    imageReady: false,
    imageError: null,
    videoLayer,
    mediaFileInput,
    videoError: videoFailure,
    videoErrorHandler,
    installToken,
    styleMode,
    styleNode,
    styleSheet,
    styleRevision: STYLE_REVISION,
    analysis: artAnalysis,
    artMetadata: ART_METADATA,
    scope: null,
    selectorsSchema: SELECTOR_CONTRACT.schema,
    metrics,
    frostCache,
    version: VERSION,
    themeId: THEME.id || "custom",
    revision: PAYLOAD_REVISION,
    detectShellAppearance,
  };
  const firstEnsureStartedAt = now();
  ensure({ root: true, parts: true });
  const initialScope = refreshScope();
  metrics.firstEnsureMs = Number((now() - firstEnsureStartedAt).toFixed(3));

  const observeAttributes = (node) => {
    if (!rootObserver || !node) return;
    rootObserver.observe(node, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-appearance", "data-color-mode"],
    });
  };
  const observePartTree = (node) => {
    if (!partObserver || !node) return;
    partObserver.observe(node, {
      childList: true, subtree: true, attributes: true,
      attributeOldValue: true,
      // Ignore our own part/surface attributes and inline palette writes.
      attributeFilter: ["class", "role", "data-composer-surface-variant",
        "data-composer-home-utility-bar-position", "data-summary-panel-variant",
        "data-radix-popper-content-wrapper", "data-testid", "contenteditable",
        "aria-hidden", "tabindex", "aria-expanded", "aria-controls", "aria-owns", "hidden", "popover", "data-state",
        "cmdk-root", "data-cmdk-root", "data-composer-expanded-top-tray", "data-codex-composer-request-navigation"],
    });
  };
  observeAttributes(document.documentElement);
  const observeBody = () => {
    observeAttributes(document.body);
    observePartTree(document.body);
  };
  if (document.body) observeBody();
  else if (typeof document.addEventListener === "function") {
    bodyReadyHandler = () => {
      if (!window[DISABLED_KEY]) {
        observeBody();
        scheduleEnsure({ root: true, scope: true, parts: true }, 0);
      }
    };
    document.addEventListener("DOMContentLoaded", bodyReadyHandler, { once: true });
  }
  const timer = setInterval(() => {
    metrics.safetyPasses += 1;
    ensure({ root: true });
  }, 30000);
  window[STATE_KEY].timer = timer;
  if (mediaHandler && mediaQuery && typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", mediaHandler);
  }
  if (motionHandler && motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", motionHandler);
  }
  if (visibilityHandler && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", visibilityHandler);
  }
  syncVideoPlayback();
  if (navigationHandler && navigationApi) {
    navigationApi.addEventListener("navigate", navigationHandler);
  }
  function startArtAnalysis() {
    const analysisPromise = artAnalysis || artMediaType === "video"
      ? Promise.resolve(null) : analyzeArt();
    window[STATE_KEY].analysisTimer = analysisTimer;
    analysisPromise.then((analysis) => {
      const state = window[STATE_KEY];
      if (!analysis || state?.installToken !== installToken || window[DISABLED_KEY]) return;
      artAnalysis = analysis;
      state.analysis = analysis;
      if (typeof THEME.artKey === "string") {
        analysisCache.set(THEME.artKey, analysis);
        while (analysisCache.size > 8) analysisCache.delete(analysisCache.keys().next().value);
      }
      ensure({ root: true });
    }).catch(() => {});
  }
  if (!fileMediaSource) startArtAnalysis();
  return {
    installed: true,
    version: VERSION,
    themeId: THEME.id || "custom",
    revision: PAYLOAD_REVISION,
    shell: resolvedShell(),
    scope: initialScope,
    styleMode,
    analysis: artAnalysis,
  };
})(__DREAM_SKIN_CSS_JSON__, __DREAM_SKIN_ART_JSON__, __DREAM_SKIN_THEME_JSON__)
