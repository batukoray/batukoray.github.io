import { wirePhotos } from "./gallery.mjs";
export async function boot(render, setup = () => {}) {
  const data = await fetch(new URL("./runtime.json", import.meta.url))
    .then((r) => {
      if (!r.ok) throw Error("Content unavailable");
      return r.json();
    })
    .catch(() => null);
  if (!data) {
    // The complete English document is already present in the static HTML.
    document.querySelectorAll("#language, button").forEach((control) => {
      control.disabled = true;
    });
    return;
  }
  const root = document.getElementById("app");
  let lang = "en";
  try {
    lang = localStorage.getItem("design-lab-language") || "en";
  } catch {}
  if (!data[lang]) lang = "en";
  let cleanup = () => {};
  let committedAt;
  const date = () => {
    if (!committedAt) return;
    const d = data[lang];
    const fallback = {
      en: "August 2026",
      tr: "Ağustos 2026",
      zh: "2026 年 8 月",
      fr: "août 2026",
      es: "agosto de 2026",
      de: "August 2026",
      ja: "2026年8月",
      ko: "2026년 8월",
    };
    const label = d.updated.replace(/<[^>]*>/g, "");
    const parsed = document.createElement("template");
    parsed.innerHTML = d.updated;
    const sourceDate =
      parsed.content.querySelector("#last-updated-date")?.textContent ||
      fallback[lang];
    const text = label.replace(
      sourceDate,
      new Intl.DateTimeFormat(d.locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(committedAt)),
    );
    document
      .querySelectorAll("[data-updated]")
      .forEach((x) => (x.textContent = text));
  };
  const mount = () => {
    cleanup();
    root.innerHTML = render(data[lang]);
    document.documentElement.lang = data[lang].locale;
    document.title = data[lang].title;
    date();
    document.getElementById("language")?.addEventListener("change", (e) => {
      lang = e.target.value;
      try {
        localStorage.setItem("design-lab-language", lang);
      } catch {}
      mount();
      document.getElementById("language")?.focus();
    });
    cleanup = setup(data[lang]) || (() => {});
    wirePhotos(data[lang]);
    document.querySelectorAll("img").forEach((img) =>
      img.addEventListener("error", () => {
        const source = img.closest("picture")?.querySelector("source");
        if (source) {
          source.remove();
          img.src = img.getAttribute("src");
        }
      }, { once: true }),
    );
    const info = document.querySelector(".language-information");
    info?.addEventListener("toggle", () => {
      if (!info.open) return;
      const bounds = info.querySelector("summary").getBoundingClientRect(),
        note = info.querySelector("p");
      note.style.position = "fixed";
      note.style.left =
        Math.max(12, Math.min(innerWidth - 282, bounds.right - 270)) + "px";
      note.style.right = "auto";
      note.style.top = bounds.bottom + 8 + "px";
    });
    window.dispatchEvent(new Event("design-lab-ready"));
  };
  document.addEventListener("pointerdown", (e) => {
    const info = document.querySelector(".language-information");
    if (info?.open && !info.contains(e.target)) info.open = false;
  });
  addEventListener("resize", () => {
    const info = document.querySelector(".language-information");
    if (info) info.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const info = document.querySelector(".language-information");
      if (info) info.open = false;
    }
  });
  mount();
  window.designLab = {
    setLanguage(l) {
      if (data[l]) {
        lang = l;
        mount();
      }
    },
    getLanguage: () => lang,
  };
  fetch(
    "https://api.github.com/repos/batukoray/batukoray.github.io/commits?sha=main&per_page=1",
    { headers: { Accept: "application/vnd.github+json" } },
  )
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(([c]) => {
      committedAt = c?.commit?.committer?.date;
      date();
    })
    .catch(() => {});
}
