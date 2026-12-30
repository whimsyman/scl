// Applies the saved look before the page is drawn, so colours don't flash.
// Settings: color, mode, and plan parts that are switched off.
globalThis.look = {
  read() { try { return { color: "red", mode: localStorage.getItem("scl-theme") || "auto", ...JSON.parse(localStorage.getItem("scl-settings") || "{}") }; } catch { return { color: "red", mode: "auto" }; } },
  apply(s) { const d = document.documentElement.dataset; d.theme = s.color; d.mode = s.mode; for (const k of ["grid", "axes", "fronts", "legend"]) d[k] = s[k] === false ? "off" : "on"; },
  save(s) { try { localStorage.setItem("scl-settings", JSON.stringify(s)); } catch { /* private window: kept until the page closes */ } this.apply(s); },
};
look.apply(look.read());
