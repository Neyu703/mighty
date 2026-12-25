// Inlined after the markup: decides whether the start animation plays and when it makes way for the app
(() => {
  const config = __SPLASH_CONFIG__;
  const splash = document.getElementById("splash");
  let preference = {};
  try {
    preference = JSON.parse(localStorage.getItem("%SPLASH_KEY%")) ?? {};
  } catch {
    // Storage blocked or unreadable: play with the defaults
  }
  if (preference.system) {
    document.documentElement.dataset.theme = "auto";
  }
  // The colours of the chosen theme, as CSS variables
  for (const [name, value] of Object.entries(preference.colours ?? {})) {
    document.documentElement.style.setProperty(name, value);
  }
  // Turned off, or iOS dropped the app in the middle of a workout and is loading it again
  if (preference.enabled === false || preference.busy) {
    splash.remove();
    return;
  }
  splash.style.setProperty("--splash-leave", `${config.leaveMs}ms`);
  const root = document.getElementById("root");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let played = false;
  let left = false;

  const leave = () => {
    if (left) {
      return;
    }
    left = true;
    splash.classList.add("splash--leaving");
    setTimeout(() => splash.remove(), config.leaveMs);
  };
  const leaveWhenReady = () => {
    if (played && root.childElementCount > 0) {
      leave();
    }
  };
  const finish = () => {
    played = true;
    leaveWhenReady();
  };
  new MutationObserver(leaveWhenReady).observe(root, { childList: true });
  setTimeout(finish, still ? 0 : config.playMs);
  setTimeout(leave, config.capMs);
  // A click, not a touch start, so the tap cannot fall through to the app
  splash.addEventListener("click", finish);
  // Never cover a start failure; errors after the app has rendered are not one
  const failed = () => {
    if (root.childElementCount === 0) {
      leave();
    }
  };
  addEventListener("error", failed, true);
  addEventListener("unhandledrejection", failed);
})();
