import {
  name,
  photo,
  language,
  intro,
  photos,
  sectionBody,
} from "../shared/fragments.mjs";
import { contactContent, ui } from "../shared/wave2.mjs";
const experienceLabel = (d) =>
  ({
    en: "Experience",
    tr: "Deneyim",
    zh: "经历",
    fr: "Expérience",
    es: "Experiencia",
    de: "Erfahrung",
    ja: "経験",
    ko: "경험",
  })[d.locale.split("-")[0]];
const picker = (d) =>
  language(d).replace(
    /<details class="language-information">[\s\S]*?<\/details>/,
    "",
  );
const campusPhotos = [
  `<picture class="role-campus"><source srcset="./images/optimized/koc-university-campus.webp" type="image/webp"><img src="./images/koc-university-campus.jpg" alt="Koç University campus" width="4096" height="2160" loading="lazy" decoding="async"></picture>`,
  `<picture class="role-campus"><source srcset="./images/optimized/ozyegin-university-campus.webp" type="image/webp"><img src="./images/ozyegin-university-campus.png" alt="Özyeğin University campus" width="2058" height="1158" loading="lazy" decoding="async"></picture>`,
];
const experience = (d) =>
  d.track
    .map(
      (x, i) =>
        `<article${campusPhotos[i] ? ' class="campus-role"' : ""}><time>${x.date}</time><img class="role-logo" src="./design-lab/variant-18/assets/${i === 0 ? "koc-homepage.png" : "ozyegin-homepage.png"}" alt="${i === 0 ? "Koç University" : "Özyeğin University"}" width="${i === 0 ? 3840 : 900}" height="${i === 0 ? 1003 : 267}" decoding="async"><h3>${x.title}</h3>${x.body}${campusPhotos[i] || ""}</article>`,
    )
    .join("");
const sectionContent = (d, id) => {
  if (id === "track") return experience(d);
  if (id === "education" || id === "numbers")
    return sectionBody(
      {
        ...d,
        sections: d.sections.map((s) =>
          s.id === id ? { ...s, subheading: "" } : s,
        ),
      },
      id,
    );
  return sectionBody(d, id);
};
export const render = (d) =>
  `<header class="dial-head"><h1><button type="button" data-all aria-label="${name}: ${ui(d)[0]}">${name}</button></h1>${picker(d)}</header><main id="main"><section id="top" class="dial-opening"><div class="dial-stage"><div class="dial-viewport"><nav class="dial-wheel" aria-label="Primary navigation">${d.nav.map((n, i) => `<a href="${n.href}" draggable="false" style="--angle:${i * 60}deg;--i:${i}"><span>${n.href === "#track" ? experienceLabel(d) : n.text}</span></a>`).join("")}</nav></div><figure>${photo(d, 0)}</figure></div><div class="dial-intro">${intro(d)}</div></section><div class="dial-document"><div class="dial-reader">${d.sections.map((s) => `<section id="${s.id}" class="dial-page"><h2>${s.heading}</h2><div>${sectionContent(d, s.id)}</div></section>`).join("")}</div><footer id="contact" class="dial-contact">${contactContent(d)}${photos(d)}</footer></div></main>`;
