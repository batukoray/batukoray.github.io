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
const introductionLabel = (d) =>
  ({
    en: "Introduction",
    tr: "Giriş",
    zh: "简介",
    fr: "Introduction",
    es: "Introducción",
    de: "Einleitung",
    ja: "自己紹介",
    ko: "소개",
  })[d.locale.split("-")[0]];
const picker = (d) =>
  language(d).replace(
    /<details class="language-information">[\s\S]*?<\/details>/,
    "",
  );
const modeControl = (d) => {
  const [hint, back] = ({
    en: ["Spin the wheel to enter wheel mode.", "Click here to return to normal view."],
    tr: ["Çark moduna geçmek için çarkı döndür.", "Normal görünüme dönmek için buraya tıkla."],
    zh: ["转动圆盘进入转盘模式。", "点击此处返回普通视图。"],
    fr: ["Faites tourner la roue pour passer en mode roue.", "Cliquez ici pour revenir à la vue normale."],
    es: ["Gira la rueda para entrar en el modo rueda.", "Haz clic aquí para volver a la vista normal."],
    de: ["Drehe das Rad, um den Radmodus zu öffnen.", "Klicke hier, um zur normalen Ansicht zurückzukehren."],
    ja: ["ホイールを回すとホイールモードになります。", "ここをクリックすると通常表示に戻ります。"],
    ko: ["휠을 돌리면 휠 모드로 전환됩니다.", "일반 보기로 돌아가려면 여기를 클릭하세요."],
  })[d.locale.split("-")[0]];
  return `<div class="dial-mode-control"><p class="dial-mode-hint">(${hint})</p><button class="dial-mode-return" type="button" data-all>(${back})</button></div>`;
};
const navigation = (d) =>
  ["#numbers", "#track", "#education", "#research", "#projects", "#contact"]
    .map((href) => d.nav.find((item) => item.href === href));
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
const education = (d) => {
  const standing = sectionBody(
    {
      ...d,
      // High Honor is already explained in the university qualifications below.
      metrics: d.metrics.slice(0, 3),
      sections: d.sections.map((s) =>
        s.id === "numbers" ? { ...s, subheading: "" } : s,
      ),
    },
    "numbers",
  );
  const heading = d.sections.find((s) => s.id === "numbers").heading;
  return d.education
    .map((x, i) => {
      // University facts live in the statistics and detailed entries. The Roles
      // bullet repeats the teaching and advising entries, so omit that summary.
      const facts = i === 0 ? "" : x.facts;
      const logo = i === 0
        ? '<img class="education-logo" src="./design-lab/variant-18/assets/ozyegin-homepage.png" alt="Özyeğin University" width="900" height="267" loading="lazy" decoding="async">'
        : '<img class="education-logo eyuboglu-logo" src="./design-lab/variant-18/assets/eyuboglu-homepage.webp" alt="Eyüboğlu Eğitim Kurumları" width="227" height="80" loading="lazy" decoding="async">';
      const title = i === 1
        ? x.institution
            .replace('href="https://www.eyuboglu.k12.tr/en"', 'href="https://www.eyuboglu.k12.tr/en/history"')
            .replace(/(?:, |，|、)(?:Istanbul|İstanbul|伊斯坦布尔|Estambul|イスタンブール|이스탄불)(?=<\/a>)/, "")
        : x.degree.split(" · ").map((degree, index) =>
            `<a href="https://${index === 0 ? "ai" : "cs"}.ozyegin.edu.tr/en" target="_blank" rel="noopener">${degree}</a>`,
          ).join(" · ");
      const institution = i === 1 ? "" : `<p>${x.institution}</p>`;
      const details = i === 0 ? x.details.replace("<h4>", "<h4>4/4 ") : x.details;
      return `<article><time>${x.date}</time>${logo}<h3>${title}</h3>${institution}${i === 0 ? `<section class="education-standing"><h4>${heading}</h4>${standing}</section>` : ""}${facts ? `<ul>${facts}</ul>` : ""}<div class="qualifications">${details}</div></article>`;
    })
    .join("");
};
const sectionContent = (d, id) => {
  if (id === "track") return experience(d);
  if (id === "education") return education(d);
  return sectionBody(d, id);
};
export const render = (d) =>
  `<header class="dial-head"><h1><button type="button" data-all aria-label="${name}: ${ui(d)[0]}">${name}</button></h1>${picker(d)}</header><main id="main"><section id="top" class="dial-opening"><div class="dial-stage"><div class="dial-viewport"><nav class="dial-wheel" aria-label="Primary navigation">${navigation(d).map((n, i) => `<a href="${n.href === "#numbers" ? "#introduction" : n.href}" draggable="false" style="--angle:${i * 60}deg;--i:${i}"><span>${n.href === "#track" ? experienceLabel(d) : n.href === "#numbers" ? introductionLabel(d) : n.text}</span></a>`).join("")}</nav></div><figure>${photo(d, 0)}</figure>${modeControl(d)}</div><div class="dial-intro"><section id="introduction" class="dial-page"><h2>${introductionLabel(d)}</h2>${intro(d)}</section></div></section><div class="dial-document"><div class="dial-reader">${d.sections.filter((s) => s.id !== "numbers").map((s) => `<section id="${s.id}" class="dial-page"><h2>${s.id === "track" ? experienceLabel(d) : s.heading}</h2><div>${sectionContent(d, s.id)}</div></section>`).join("")}</div><footer id="contact" class="dial-contact">${contactContent(d)}${photos(d)}</footer></div></main>`;
