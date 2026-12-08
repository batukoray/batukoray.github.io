import {
  name,
  photo,
  intro,
  photos,
  heading,
  sectionBody,
  rawSectionBody,
} from "../shared/fragments.mjs";
import { contactContent } from "../shared/wave2.mjs";
const portraitPath = "M .16 0 H .84 C .912 0 .94912 0 .97456 .02544 C 1 .05088 1 .088 1 .16 V .84 C 1 .912 1 .94912 .97456 .97456 C .94912 1 .912 1 .84 1 H .16 C .088 1 .05088 1 .02544 .97456 C 0 .94912 0 .912 0 .84 V .16 C 0 .088 0 .05088 .02544 .02544 C .05088 0 .088 0 .16 0 Z";
const portraitClip = `<svg class="portrait-clip" aria-hidden="true" focusable="false" width="0" height="0"><defs><clipPath id="portrait-continuous-corners" clipPathUnits="objectBoundingBox"><path d="${portraitPath}"/></clipPath><clipPath id="education-logo-corners" clipPathUnits="objectBoundingBox"><path d="M .0675 0 H .9325 C .962875 0 .978535 0 .9892675 .02544 C 1 .05088 1 .088 1 .16 V .84 C 1 .912 1 .94912 .9892675 .97456 C .978535 1 .962875 1 .9325 1 H .0675 C .037125 1 .021465 1 .0107325 .97456 C 0 .94912 0 .912 0 .84 V .16 C 0 .088 0 .05088 .0107325 .02544 C .021465 0 .037125 0 .0675 0 Z"/></clipPath></defs></svg>`;
const portraitOutline = `<svg class="portrait-outline" aria-hidden="true" focusable="false" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${portraitPath}"/></svg>`;
const paperTitle = "A CPI-Weighted Web-Based Price Index for Monitoring Inflation and Cost of Living in Türkiye";
const paperLabels = {
  en: "Paper", tr: "Makale", zh: "论文", fr: "Article",
  es: "Artículo", de: "Artikel", ja: "論文", ko: "논문",
};
const projects = (d) => {
  const body = sectionBody(d, "projects");
  const label = paperLabels[d.locale.split("-")[0]] || paperLabels.en;
  return body.replace("</article>", `<p>${label}: <cite>${paperTitle}</cite>.</p></article>`);
};
const kocLogo = `<a class="news-role-logo" href="https://www.ku.edu.tr/en/" target="_blank" rel="noopener" aria-label="Koç University"><picture><source srcset="./design-lab/variant-18/assets/koc-homepage.webp" type="image/webp"><img src="./design-lab/variant-18/assets/koc-homepage.png" alt="" width="3840" height="1003" decoding="async"></picture></a>`;
const ozyeginLogo = `<a class="news-role-logo" href="https://www.ozyegin.edu.tr/en" target="_blank" rel="noopener" aria-label="Özyeğin University"><img src="./design-lab/variant-17/ozyegin-university-black.svg" alt="" width="1200" height="356" decoding="async"></a>`;
const track = (d) => {
  let index = 0;
  return rawSectionBody(d, "track").replaceAll("</time>", () => `</time>${[kocLogo, ozyeginLogo][index++] || ""}`);
};
export const render = (d) =>
  `${portraitClip}<main id="main"><section class="news-opening" id="top"><h1>${name}</h1><div class="news-lead"><figure>${photo(d, 0)}${portraitOutline}</figure><div>${intro(d)}</div></div><div class="news-front"><div id="track"><h2>${heading(d, "track")}</h2>${track(d)}</div><aside id="research"><h2>${heading(d, "research")}</h2>${rawSectionBody(d, "research")}</aside></div></section>${documentContent(d)}</main>`;
const courseworkLabels = {
  en: ["Relevant Coursework", "Completed", "Fall 2026/27 · In progress"],
  tr: ["İlgili Dersler", "Tamamlanan", "2026/27 Güz · Devam ediyor"],
  zh: ["相关课程", "已完成", "2026/27 秋季 · 修读中"],
  fr: ["Cours pertinents", "Terminés", "Automne 2026/27 · En cours"],
  es: ["Asignaturas relevantes", "Completadas", "Otoño 2026/27 · En curso"],
  de: ["Relevante Lehrveranstaltungen", "Abgeschlossen", "Herbst 2026/27 · Laufend"],
  ja: ["関連科目", "修了", "2026/27年秋学期 · 履修中"],
  ko: ["관련 교과목", "이수 완료", "2026/27 가을학기 · 수강 중"],
};
const coursework = (d) => {
  const [title, completed, current] = courseworkLabels[d.locale.split("-")[0]] || courseworkLabels.en;
  return `<li><strong>${title} (${completed})</strong> Introduction to Natural Language Processing · Introduction to Data Science · Data Structures and Algorithms · Probability and Statistics · Linear Algebra · Operations Research I</li><li><strong>${title} (${current})</strong> Large Language Models · Introduction to Machine Learning · Introduction to Artificial Intelligence · Database Management Systems</li>`;
};
const education = (d) => {
  const educationLogos = [
    `<a class="education-logo" href="https://www.ozyegin.edu.tr/en" target="_blank" rel="noopener" aria-label="Özyeğin University"><img src="./design-lab/variant-17/ozyegin-university-black.svg" alt="" width="453" height="135" loading="lazy" decoding="async"></a>`,
    `<a class="education-logo education-logo-eyuboglu" href="https://www.eyuboglu.k12.tr/en" target="_blank" rel="noopener" aria-label="Eyüboğlu Eğitim Kurumları"><img src="./design-lab/variant-18/assets/eyuboglu-homepage.webp" alt="" width="227" height="80" loading="lazy" decoding="async"></a>`,
  ];
  let index = 0;
  return rawSectionBody(d, "education")
    .replace("<article><time>", '<article><div class="education-summary"><time>')
    .replaceAll("<time>", '<div class="education-meta"><time>')
    .replaceAll("</time>", () => `</time>${educationLogos[index++] || ""}</div>`)
    .replace("</h3><p>", " · ")
    .replace("</p><ul>", "</h3><ul>")
    .replace("</ul>", `${coursework(d)}</ul>`)
    .replace('<div class="qualifications">', '</div><div class="qualifications">')
    .replace("</h3><p>", " · ")
    .replace('</p><div class="qualifications">', '</h3><div class="qualifications">');
};
const documentContent = (d) =>
  `<div class="news-document"><section id="projects" class="news-work"><header><h2>${heading(d, "projects")}</h2></header><div>${projects(d)}</div></section><div class="news-record" id="numbers"><section id="education"><h2>${heading(d, "education")}</h2>${education(d)}</section></div><footer id="contact">${contactContent(d, { obfuscateEmails: true })}${photos(d)}</footer></div>`;
