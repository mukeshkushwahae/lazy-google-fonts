/*!
 * Lazy Google Fonts
 * =========================================
 * A pure JavaScript plugin to lazy-load Google Fonts without blocking render.
 *
 * Version: 1.0.0
 *
 * Author: Mukesh Kushwaha
 * GitHub: https://github.com/mukeshkushwahae
 *
 * License: MIT
 *
 * PURPOSE
 * -------
 * This plugin delays loading of Google Fonts to improve:
 * - PageSpeed Insights score
 * - Core Web Vitals (FCP, LCP)
 * - Initial render performance
 *
 * DESIGN PRINCIPLES
 * -----------------
 * 1. Pure JavaScript (no build tools, no dependencies)
 * 2. Zero render-blocking CSS
 * 3. Deterministic and predictable loading behavior
 * 4. Safe for CDN usage, WordPress, and Blogger
 * 5. Readable, auditable, and maintainable source code
 */

(function (window, document) {
  "use strict";

  /* ======================================================================
   * INTERNAL STATE (MODULE LEVEL)
   * ======================================================================
   */

  /**
   * Ensures the plugin is initialized only once.
   * This is important for:
   * - SPAs
   * - PJAX navigation
   * - Accidental duplicate script loading
   */
  var HAS_INITIALIZED = false;

  /**
   * Tracks fonts already injected into the DOM.
   * Prevents duplicate <link> elements.
   */
  var LOADED_FONT_URLS = {};

  /**
   * localStorage key for cache timestamp.
   */
  var CACHE_KEY = "__LAZY_GOOGLE_FONTS_CACHE__";

  /* ======================================================================
   * DEFAULT CONFIGURATION
   * ======================================================================
   */

  /**
   * Default configuration object.
   * User options are shallow-merged over this.
   */
  var DEFAULT_CONFIG = {
    /**
     * Determines how font URLs are collected:
     * - auto    : detect existing Google Fonts in DOM
     * - manual  : user provides font URLs
     * - builder : user provides font config objects
     * - hybrid  : combination of all
     */
    mode: "auto",

    /**
     * Used when mode = manual or hybrid
     */
    manualFonts: [],

    /**
     * Used when mode = builder or hybrid
     * Example:
     * { family: "Poppins", weights: [300,400,600], display: "swap" }
     */
    builderFonts: [],

    /**
     * Controls WHEN fonts are loaded
     */
    strategy: {
      type: "interaction", // interaction | viewport | idle | timeout | instant
      events: ["scroll", "mousemove", "touchstart", "click"],
      timeout: 3000,
      viewportMargin: "200px"
    },

    /**
     * Performance options
     */
    preconnect: true,
    cache: true,
    cacheDays: 7,

    /**
     * Debug logging
     */
    debug: false
  };

  /* ======================================================================
   * LOGGING UTILITY
   * ======================================================================
   */

  /**
   * Logs messages only when debug mode is enabled.
   * Prevents unnecessary console output in production.
   */
  function debugLog(config) {
    if (!config.debug) return;
    console.log.apply(console, arguments);
  }

  /* ======================================================================
   * CACHE HANDLING
   * ======================================================================
   */

  /**
   * Checks whether cached fonts are still valid.
   * Cache validity is based on elapsed days.
   */
  function isCacheValid(days) {
    try {
      var timestamp = localStorage.getItem(CACHE_KEY);
      if (!timestamp) return false;

      var ageInDays = (Date.now() - Number(timestamp)) / 86400000;
      return ageInDays < days;
    } catch (e) {
      return false;
    }
  }

  /**
   * Saves the current timestamp to localStorage.
   */
  function saveCacheTimestamp() {
    try {
      localStorage.setItem(CACHE_KEY, Date.now());
    } catch (e) {}
  }

  /* ======================================================================
   * NETWORK & VISIBILITY SAFETY
   * ======================================================================
   */

  /**
   * Detects slow network conditions (2G / Save-Data).
   */
  function isSlowNetwork() {
    var conn =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;

    if (!conn) return false;
    return conn.saveData || /2g/.test(conn.effectiveType);
  }

  /**
   * Ensures fonts are not loaded while the tab is hidden.
   */
  function waitUntilVisible(callback) {
    if (document.visibilityState === "visible") {
      callback();
      return;
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
        callback();
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  /* ======================================================================
   * GOOGLE FONT AUTO-DETECTION
   * ======================================================================
   */

  /**
   * Detects existing Google Fonts <link> tags in the document.
   * Useful for WordPress / Blogger themes.
   */
  function detectGoogleFontLinks() {
    var links = document.querySelectorAll("link[rel='stylesheet']");
    var urls = [];

    for (var i = 0; i < links.length; i++) {
      if (links[i].href.indexOf("fonts.googleapis.com") !== -1) {
        urls.push(links[i].href);
      }
    }

    return urls;
  }

  /* ======================================================================
   * GOOGLE FONT URL BUILDER
   * ======================================================================
   */

  /**
   * Builds Google Fonts URLs from structured font objects.
   */
  function buildFontUrls(fontConfigs) {
    var urls = [];

    for (var i = 0; i < fontConfigs.length; i++) {
      var font = fontConfigs[i];
      var family = font.family.replace(/\s+/g, "+");
      var weights = (font.weights || [400]).join(";");
      var display = font.display || "swap";

      var url =
        "https://fonts.googleapis.com/css2?family=" +
        family +
        ":wght@" +
        weights +
        "&display=" +
        display;

      urls.push(url);
    }

    return urls;
  }

  /* ======================================================================
   * FONT RESOLUTION PIPELINE
   * ======================================================================
   */

  /**
   * Resolves final list of font URLs based on mode.
   * Ensures strict deduplication.
   */
  function resolveFontUrls(config) {
    var urls = [];

    if (config.mode === "auto" || config.mode === "hybrid") {
      urls = urls.concat(detectGoogleFontLinks());
    }

    if (config.mode === "manual" || config.mode === "hybrid") {
      urls = urls.concat(config.manualFonts);
    }

    if (config.mode === "builder" || config.mode === "hybrid") {
      urls = urls.concat(buildFontUrls(config.builderFonts));
    }

    var unique = {};
    var finalUrls = [];

    for (var i = 0; i < urls.length; i++) {
      if (!unique[urls[i]]) {
        unique[urls[i]] = true;
        finalUrls.push(urls[i]);
      }
    }

    return finalUrls;
  }

  /* ======================================================================
   * FONT INJECTION (CRITICAL PERFORMANCE PATH)
   * ======================================================================
   */

  /**
   * Injects Google Font stylesheets using non-blocking technique.
   */
  function injectFonts(urls, config) {
    var head = document.head;

    // Preconnect optimization
    if (config.preconnect) {
      ["https://fonts.googleapis.com", "https://fonts.gstatic.com"].forEach(
        function (href) {
          if (!document.querySelector("link[href='" + href + "']")) {
            var pre = document.createElement("link");
            pre.rel = "preconnect";
            pre.href = href;
            pre.crossOrigin = "anonymous";
            head.appendChild(pre);
          }
        }
      );
    }

    // Inject font stylesheets
    for (var i = 0; i < urls.length; i++) {
      if (LOADED_FONT_URLS[urls[i]]) continue;

      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = urls[i];

      // Non-render-blocking technique
      link.media = "print";
      link.onload = function () {
        this.media = "all";
      };

      head.appendChild(link);
      LOADED_FONT_URLS[urls[i]] = true;
    }
  }

  /* ======================================================================
   * LOAD STRATEGIES
   * ======================================================================
   */

  /**
   * Determines WHEN font loading occurs.
   */
  function scheduleLoad(strategy, callback) {
    switch (strategy.type) {
      case "instant":
        callback();
        break;

      case "idle":
        if ("requestIdleCallback" in window) {
          requestIdleCallback(callback);
        } else {
          setTimeout(callback, 1);
        }
        break;

      case "timeout":
        setTimeout(callback, strategy.timeout || 3000);
        break;

      case "viewport":
        if (!("IntersectionObserver" in window)) {
          callback();
          return;
        }

        var observer = new IntersectionObserver(
          function (entries) {
            if (entries[0].isIntersecting) {
              callback();
              observer.disconnect();
            }
          },
          { rootMargin: strategy.viewportMargin || "200px" }
        );

        observer.observe(document.body);
        break;

      default:
        var events = strategy.events || [];
        var handler = function () {
          callback();
          for (var i = 0; i < events.length; i++) {
            window.removeEventListener(events[i], handler);
          }
        };

        for (var i = 0; i < events.length; i++) {
          window.addEventListener(events[i], handler, { passive: true });
        }
    }
  }

  /* ======================================================================
   * PUBLIC INITIALIZATION METHOD
   * ======================================================================
   */

  function init(userConfig) {
    if (HAS_INITIALIZED) return;
    HAS_INITIALIZED = true;

    // Merge user config with defaults
    var config = {};
    for (var key in DEFAULT_CONFIG) config[key] = DEFAULT_CONFIG[key];
    for (var userKey in userConfig) config[userKey] = userConfig[userKey];

    debugLog(config, "Lazy Google Fonts initialized", config);

    var fontUrls = resolveFontUrls(config);
    if (!fontUrls.length) return;

    waitUntilVisible(function () {
      if (config.cache && isCacheValid(config.cacheDays)) {
        injectFonts(fontUrls, config);
        return;
      }

      if (isSlowNetwork()) {
        setTimeout(function () {
          injectFonts(fontUrls, config);
          saveCacheTimestamp();
        }, 2000);
      } else {
        scheduleLoad(config.strategy, function () {
          injectFonts(fontUrls, config);
          saveCacheTimestamp();
        });
      }
    });
  }

  /* ======================================================================
   * GLOBAL EXPORT
   * ======================================================================
   */

  window.LazyGoogleFonts = {
    init: init
  };

})(window, document);
