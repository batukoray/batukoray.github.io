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
const portrait = (d) => {
  const [expand, collapse] = ({
    en: ["Hold to enlarge portrait", "Release to show wheel controls"],
    tr: ["Portreyi büyütmek için basılı tut", "Çark kontrollerini görmek için bırak"],
    zh: ["按住以放大肖像", "松开以显示转盘控件"],
    fr: ["Maintenez pour agrandir le portrait", "Relâchez pour afficher les commandes de la roue"],
    es: ["Mantén pulsado para ampliar el retrato", "Suelta para mostrar los controles de la rueda"],
    de: ["Gedrückt halten, um das Porträt zu vergrößern", "Loslassen, um die Radsteuerung anzuzeigen"],
    ja: ["長押しでポートレートを拡大", "離すとホイール操作を表示"],
    ko: ["길게 눌러 인물 사진 확대", "놓으면 휠 컨트롤 표시"],
  })[d.locale.split("-")[0]];
  return `<figure><button class="dial-portrait" type="button" aria-expanded="false" aria-controls="dial-portrait-image" aria-label="${expand}" data-expand-label="${expand}" data-collapse-label="${collapse}">${photo(d, 0, "dial-portrait-image").replace("<picture", '<picture id="dial-portrait-image"')}</button></figure>`;
};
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
        `<article${campusPhotos[i] ? ' class="campus-role"' : ""}><time>${x.date}</time><picture class="logo-source"><source srcset="./design-lab/variant-18/assets/${i === 0 ? "koc-homepage.webp" : "ozyegin-homepage.webp"}" type="image/webp"><img class="role-logo" src="./design-lab/variant-18/assets/${i === 0 ? "koc-homepage.png" : "ozyegin-homepage.png"}" alt="${i === 0 ? "Koç University" : "Özyeğin University"}" width="${i === 0 ? 3840 : 900}" height="${i === 0 ? 1003 : 267}" decoding="async"></picture><h3>${x.title}</h3>${x.body}${campusPhotos[i] || ""}</article>`,
    )
    .join("");
const universityDetails = (d, details) => {
  const [honor, scholarship, advisor, ...remaining] =
    details.match(/<section\b[\s\S]*?<\/section>/g);
  const [awards, activities] = ({
    en: ["Awards", "Activities"],
    tr: ["Ödüller", "Faaliyetler"],
    zh: ["奖项", "活动"],
    fr: ["Distinctions", "Activités"],
    es: ["Premios", "Actividades"],
    de: ["Auszeichnungen", "Aktivitäten"],
    ja: ["受賞・表彰", "活動"],
    ko: ["수상", "활동"],
  })[d.locale.split("-")[0]];
  const entries = (html) => html.replaceAll("<h4>", "<h5>").replaceAll("</h4>", "</h5>");
  return `<section class="education-group"><h4>${awards}</h4><div class="qualifications">${entries(scholarship + honor.replace("<h4>", "<h4>4/4 "))}</div></section><section class="education-group"><h4>${activities}</h4><div class="qualifications">${entries(advisor)}</div></section><div class="qualifications">${remaining.join("")}</div>`;
};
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
        ? '<picture class="logo-source"><source srcset="./design-lab/variant-18/assets/ozyegin-homepage.webp" type="image/webp"><img class="education-logo" src="./design-lab/variant-18/assets/ozyegin-homepage.png" alt="Özyeğin University" width="900" height="267" loading="lazy" decoding="async"></picture>'
        : '<img class="education-logo eyuboglu-logo" src="./design-lab/variant-18/assets/eyuboglu-homepage.webp" alt="Eyüboğlu Eğitim Kurumları" width="227" height="80" loading="lazy" decoding="async">';
      const title = i === 1
        ? x.institution
            .replace('href="https://www.eyuboglu.k12.tr/en"', 'href="https://www.eyuboglu.k12.tr/en/history"')
            .replace(/(?:, |，|、)(?:Istanbul|İstanbul|伊斯坦布尔|Estambul|イスタンブール|이스탄불)(?=<\/a>)/, "")
        : x.degree.split(" · ").map((degree, index) =>
            `<a href="https://${index === 0 ? "ai" : "cs"}.ozyegin.edu.tr/en" target="_blank" rel="noopener">${degree}</a>`,
          ).join(" · ");
      const institution = i === 1 ? "" : `<p>${x.institution}</p>`;
      const details = i === 0 ? universityDetails(d, x.details) : `<div class="qualifications">${x.details}</div>`;
      return `<article><time>${x.date}</time>${logo}<h3>${title}</h3>${institution}${i === 0 ? `<section class="education-standing"><h4>${heading}</h4>${standing}</section>` : ""}${facts ? `<ul>${facts}</ul>` : ""}${details}</article>`;
    })
    .join("");
};
const sectionContent = (d, id) => {
  if (id === "track") return experience(d);
  if (id === "education") return education(d);
  return sectionBody(d, id);
};
export const render = (d) =>
  `<header class="dial-head"><h1><button class="name-water" type="button" data-all aria-label="${name}: ${ui(d)[0]}"><span class="name-water-label">${name}</span></button></h1><div class="dial-head-actions"><a class="academia-link" href="./academia/">Batu's Academia</a>${picker(d)}</div></header><main id="main"><section id="top" class="dial-opening"><div class="dial-stage"><div class="dial-viewport"><nav class="dial-wheel" aria-label="Primary navigation">${navigation(d).map((n, i) => `<a href="${n.href === "#numbers" ? "#introduction" : n.href}" draggable="false" style="--angle:${i * 60}deg;--i:${i}"><span>${n.href === "#track" ? experienceLabel(d) : n.href === "#numbers" ? introductionLabel(d) : n.text}</span></a>`).join("")}</nav></div>${portrait(d)}${modeControl(d)}</div><div class="dial-intro"><section id="introduction" class="dial-page"><h2>${introductionLabel(d)}</h2>${intro(d)}</section></div></section><div class="dial-document"><div class="dial-reader">${d.sections.filter((s) => s.id !== "numbers").map((s) => `<section id="${s.id}" class="dial-page"><h2>${s.id === "track" ? experienceLabel(d) : s.heading}</h2><div>${sectionContent(d, s.id)}</div></section>`).join("")}</div><footer id="contact" class="dial-contact">${contactContent(d)}${photos(d)}</footer></div></main>`;
