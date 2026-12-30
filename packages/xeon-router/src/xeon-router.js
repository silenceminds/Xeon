// Xeon Router — lightweight client-side router for Xeon applications.
// Provides URL-based navigation without page reloads, in hash or history mode.
//
// Included automatically in `dist/` when [router] is enabled in xeon.toml.

const HASH = "hash";
const HISTORY = "history";

function createRouter(config) {
  config = config || {};
  const state = {
    mode: config.mode === HISTORY ? HISTORY : HASH,
    routes: [], // [{ path: string, component: Function|Node|string }]
    current: "/",
    mountId: config.mountId || "root",
    listeners: [],
    mounted: false,
    suppressNextHashChange: false,
  };

  function getPath() {
    if (typeof location === "undefined") return state.current || "/";
    if (state.mode === HASH) {
      const hash = location.hash;
      const raw = hash.startsWith("#") ? hash.slice(1) : hash;
      if (!raw) return "/";
      return raw.startsWith("/") ? raw : "/" + raw;
    }
    return location.pathname || "/";
  }

  function matchRoute(path) {
    // 1. Exact match first
    for (let i = 0; i < state.routes.length; i++) {
      if (state.routes[i].path === path) return state.routes[i];
    }
    // 2. Longest segment-boundary prefix match (excluding "/" and "*")
    let best = null;
    let bestLen = -1;
    let wildcard = null;
    for (let i = 0; i < state.routes.length; i++) {
      const r = state.routes[i];
      if (r.path === "*") {
        wildcard = r;
        continue;
      }
      if (r.path === "/") continue;
      const prefix = r.path.endsWith("/") ? r.path : r.path + "/";
      if (path.startsWith(prefix) && r.path.length > bestLen) {
        best = r;
        bestLen = r.path.length;
      }
    }
    return best || wildcard;
  }

  function mountComponent(component) {
    if (typeof document === "undefined") return;
    const el = document.getElementById(state.mountId);
    if (!el) return;
    el.innerHTML = "";
    if (typeof component === "function") {
      // If XeonRuntime.render is present, use it so stateful components keep working
      if (typeof globalThis !== "undefined" && globalThis.XeonRuntime && typeof globalThis.XeonRuntime.render === "function") {
        globalThis.XeonRuntime.render(component, el);
        return;
      }
      const out = component();
      if (out != null) {
        if (typeof out === "object" && (out.nodeType === 1 || out.nodeType === 3 || out.nodeType === 11)) {
          el.appendChild(out);
        } else {
          el.appendChild(document.createTextNode(String(out)));
        }
      }
    } else if (component && typeof component === "object" && (component.nodeType === 1 || component.nodeType === 3 || component.nodeType === 11)) {
      el.appendChild(component);
    } else if (component != null) {
      el.appendChild(document.createTextNode(String(component)));
    }
  }

  function render() {
    const path = getPath();
    state.current = path;
    const matched = matchRoute(path);
    if (matched) {
      mountComponent(matched.component);
    }
    for (let i = 0; i < state.listeners.length; i++) {
      state.listeners[i](path, matched);
    }
  }

  function onHashChange() {
    if (state.suppressNextHashChange) {
      state.suppressNextHashChange = false;
      return;
    }
    render();
  }

  function register(path, component) {
    state.routes.push({ path: path, component: component });
    if (state.mounted) {
      render();
    }
  }

  function navigate(to) {
    const normalized = to.startsWith("/") ? to : "/" + to;
    if (state.mode === HASH) {
      if (typeof location !== "undefined") {
        const nextHash = "#" + normalized;
        if (location.hash !== nextHash) {
          state.suppressNextHashChange = true;
          location.hash = normalized;
        }
      }
    } else if (typeof history !== "undefined" && typeof history.pushState === "function") {
      history.pushState(null, "", normalized);
    }
    render();
  }

  if (typeof window !== "undefined") {
    window.addEventListener("popstate", render);
    window.addEventListener("hashchange", onHashChange);
  }

  function destroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("popstate", render);
      window.removeEventListener("hashchange", onHashChange);
    }
    state.listeners.length = 0;
    state.mounted = false;
    if (typeof globalThis !== "undefined" && globalThis.XeonRouterInstance === router) {
      globalThis.XeonRouterInstance = null;
    }
  }

  const router = {
    register: register,
    navigate: navigate,
    getCurrentRoute: function () { return state.current; },
    getMode: function () { return state.mode; },
    onRouteChange: function (cb) {
      state.listeners.push(cb);
      return function () {
        const idx = state.listeners.indexOf(cb);
        if (idx >= 0) state.listeners.splice(idx, 1);
      };
    },
    mount: function (id) {
      if (typeof id === "string") {
        state.mountId = id;
      }
      state.mounted = true;
      render();
    },
    matchRoute: matchRoute,
    destroy: destroy,
  };

  if (typeof globalThis !== "undefined") {
    globalThis.XeonRouterInstance = router;
  }

  return router;
}

function appendLinkChildren(anchor, children) {
  if (children == null) return;
  if (Array.isArray(children)) {
    for (let i = 0; i < children.length; i++) {
      appendLinkChildren(anchor, children[i]);
    }
    return;
  }
  if (typeof children === "object" && (children.nodeType === 1 || children.nodeType === 3 || children.nodeType === 11)) {
    anchor.appendChild(children);
    return;
  }
  anchor.appendChild(document.createTextNode(String(children)));
}

// Declarative <Link to="/about"> equivalent (returned as an anchor element).
function Link(to, children) {
  const a = document.createElement("a");
  const instance = typeof globalThis !== "undefined" ? globalThis.XeonRouterInstance : null;
  const normalized = to.startsWith("/") ? to : "/" + to;
  if (instance && instance.getMode() === HASH) {
    a.href = "#" + normalized;
  } else {
    a.href = to;
  }
  appendLinkChildren(a, children);
  a.addEventListener("click", function (e) {
    e.preventDefault();
    const active = typeof globalThis !== "undefined" ? globalThis.XeonRouterInstance : null;
    if (active) {
      active.navigate(to);
    }
  });
  return a;
}

// Declarative <Route path="/" component={App} /> equivalent.
function Route(path, component) {
  const instance = typeof globalThis !== "undefined" ? globalThis.XeonRouterInstance : null;
  if (instance) {
    instance.register(path, component);
  }
  return null;
}

// useRoute() hook equivalent.
function useRoute() {
  const instance = typeof globalThis !== "undefined" ? globalThis.XeonRouterInstance : null;
  return instance ? instance.getCurrentRoute() : "/";
}

const XeonRouter = {
  createRouter: createRouter,
  Link: Link,
  Route: Route,
  useRoute: useRoute,
};

if (typeof globalThis !== "undefined") {
  globalThis.XeonRouter = XeonRouter;
}

export { createRouter, Link, Route, useRoute };

export default XeonRouter;
