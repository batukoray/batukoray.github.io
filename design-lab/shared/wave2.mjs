// Factual HTML fragments only. Each variant owns its composition and behavior.
export const contactContent = (d, { obfuscateEmails = false } = {}) =>
  `<h2>${d.contact.heading}</h2><p>${d.contact.body}</p><ul>${d.contact.links.map((a) => {
    if (!a.href && a.label.includes(" [at] ")) {
      if (obfuscateEmails) return `<li>${a.label}</li>`;
      return `<li><a href="mailto:${a.label.replace(" [at] ", "@").replaceAll(" ", "")}">${a.label}</a></li>`;
    }
    return `<li><a href="${a.href}" ${a.target ? 'target="_blank" rel="noopener"' : ""}>${a.label}</a></li>`;
  }).join("")}</ul><p><a href="./personal/">${d.contact.personal}</a></p>`;
export const ui = (d) =>
  ({
    en: [
      "Show all sections",
      "Reading width",
      "Reset",
      "Full page",
      "Move reading area",
      "Photograph opening",
      "Previous section",
      "Next section",
    ],
    tr: [
      "Tüm bölümleri göster",
      "Okuma genişliği",
      "Sıfırla",
      "Tam sayfa",
      "Okuma alanını taşı",
      "Fotoğraf açıklığı",
      "Önceki bölüm",
      "Sonraki bölüm",
    ],
    zh: [
      "显示所有部分",
      "阅读宽度",
      "重置",
      "整页",
      "移动阅读区域",
      "照片开口",
      "上一部分",
      "下一部分",
    ],
    fr: [
      "Afficher toutes les sections",
      "Largeur de lecture",
      "Réinitialiser",
      "Pleine page",
      "Déplacer la zone de lecture",
      "Ouverture de la photographie",
      "Section précédente",
      "Section suivante",
    ],
    es: [
      "Mostrar todas las secciones",
      "Ancho de lectura",
      "Restablecer",
      "Página completa",
      "Mover el área de lectura",
      "Apertura de la fotografía",
      "Sección anterior",
      "Sección siguiente",
    ],
    de: [
      "Alle Abschnitte anzeigen",
      "Lesebreite",
      "Zurücksetzen",
      "Ganze Seite",
      "Lesebereich verschieben",
      "Fotoöffnung",
      "Vorheriger Abschnitt",
      "Nächster Abschnitt",
    ],
    ja: [
      "すべてのセクション",
      "読み取り幅",
      "リセット",
      "ページ全体",
      "読み取り領域を移動",
      "写真の開口部",
      "前のセクション",
      "次のセクション",
    ],
    ko: [
      "모든 섹션 표시",
      "읽기 너비",
      "초기화",
      "전체 페이지",
      "읽기 영역 이동",
      "사진 열기",
      "이전 섹션",
      "다음 섹션",
    ],
  })[d.locale.split("-")[0]];
