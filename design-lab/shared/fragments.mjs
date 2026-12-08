import { projectPath } from "./paths.mjs";
import { controls } from "./controls.mjs";
export const name = "Batu Koray Masak";
export const photo = (d, i = 0, cls = "") =>
  `<picture class="${cls}"><source srcset="${projectPath(d.photos[i].webp)}" type="image/webp"><img src="${projectPath(d.photos[i].src)}" alt="${d.photos[i].alt.replaceAll('"', "&quot;")}" width="1600" height="1600" loading="eager" decoding="async"></picture>`;
export const nav = (d) =>
  `<nav aria-label="Primary navigation">${d.nav.map((n) => `<a href="${n.href}">${n.text}</a>`).join("")}</nav>`;
export const languageSelect = (d, { showLabel = true } = {}) =>
  `<label class="language">${showLabel ? `<span>${{ en: "Language", tr: "Dil", zh: "语言", fr: "Langue", es: "Idioma", de: "Sprache", ja: "言語", ko: "언어" }[d.locale.split("-")[0]] || "Language"}</span>` : ""}<select aria-label="Language" id="language">${Object.entries(
    {
      en: "English",
      tr: "Türkçe",
      zh: "中文",
      fr: "Français",
      es: "Español",
      de: "Deutsch",
      ja: "日本語",
      ko: "한국어",
    },
  )
    .map(
      ([k, v]) =>
        `<option value="${k}" ${d.locale.split("-")[0] === k ? "selected" : ""}>${v}</option>`,
    )
    .join("")}</select></label>`;
export const intro = (d) =>
  `<div class="intro">${d.intro}</div><small class="updated" data-updated>${d.updated}</small>`;
export const heading = (d, id) => d.sections.find((s) => s.id === id).heading;
export const rawSectionBody = (d, id) => {
  if (id === "track")
    return d.track
      .map(
        (x) =>
          `<article><time>${x.date}</time><h3>${x.title}</h3>${x.body}</article>`,
      )
      .join("");
  if (id === "numbers")
    return `<dl>${d.metrics.map((x) => `<div><dt>${x.title}</dt><dd><b>${x.value}</b><p>${x.body}</p></dd></div>`).join("")}</dl>`;
  if (id === "education")
    return d.education
      .map(
        (x) =>
          `<article><time>${x.date}</time><h3>${x.degree}</h3><p>${x.institution}</p>${x.facts ? `<ul>${x.facts}</ul>` : ""}<div class="qualifications">${x.details}</div></article>`,
      )
      .join("");
  if (id === "research")
    return d.research
      .map((x) => `<article><h3>${x.title}</h3><p>${x.body}</p></article>`)
      .join("");
  if (id === "projects")
    return d.projects
      .map(
        (x) =>
          `<article><small>${x.tag}</small><h3>${x.title.includes("<a") ? x.title : `<a href="${x.href}" target="_blank" rel="noopener">${x.title}</a>`}</h3><p>${x.body}</p>${x.status ? `<small>${x.status}</small>` : ""}</article>`,
      )
      .join("");
};
export const languageNote = (d) =>
  `<p class="language-note">${d.languageNote}</p>`;
export const footer = (d) =>
  `<footer id="contact">${d.footer.replaceAll('href="/personal/"', 'href="./personal/"')}${languageNote(d)}</footer>`;
export const photos = (d) => {
  const labels = {
    en: "Photographs",
    tr: "Fotoğraflar",
    zh: "照片",
    fr: "Photographies",
    es: "Fotografías",
    de: "Fotografien",
    ja: "写真",
    ko: "사진",
  };
  return `<div class="photo-browser"><button class="photo-browser-open" type="button" data-photo="0">${labels[d.locale.split("-")[0]] || labels.en}</button></div>`;
};

export const sectionBody = (d, id) => {
  const desc = d.sections.find((s) => s.id === id)?.subheading;
  return `${desc ? `<p class="section-description">${desc}</p>` : ""}${rawSectionBody(d, id)}`;
};

export const language = (d) =>
  `<div class="language-control">${languageSelect(d)}<details class="language-information"><summary aria-label="${controls(d).information}">ⓘ</summary><p>${d.languageNote}</p></details></div>`;
