const copy = {
  en: [
    "Language information",
    "Close",
    "Show previous photograph",
    "Show next photograph",
  ],
  tr: [
    "Dil bilgisi",
    "Kapat",
    "Önceki fotoğrafı göster",
    "Sonraki fotoğrafı göster",
  ],
  zh: ["语言说明", "关闭", "显示上一张照片", "显示下一张照片"],
  fr: [
    "Informations sur les langues",
    "Fermer",
    "Afficher la photo précédente",
    "Afficher la photo suivante",
  ],
  es: [
    "Información sobre idiomas",
    "Cerrar",
    "Mostrar la fotografía anterior",
    "Mostrar la siguiente fotografía",
  ],
  de: [
    "Sprachinformationen",
    "Schließen",
    "Vorheriges Foto anzeigen",
    "Nächstes Foto anzeigen",
  ],
  ja: ["言語について", "閉じる", "前の写真を表示", "次の写真を表示"],
  ko: ["언어 안내", "닫기", "이전 사진 보기", "다음 사진 보기"],
};
export function controls(d) {
  const [information, close, previous, next] =
    copy[d.locale.split("-")[0]] || copy.en;
  return { information, close, previous, next };
}
