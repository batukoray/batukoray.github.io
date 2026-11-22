import { projectPath } from "./paths.mjs";
import { controls } from "./controls.mjs";

const messages = {
  en: ["Loading photograph…", "This photograph couldn't load.", "Try again", "Photographs"],
  tr: ["Fotoğraf yükleniyor…", "Bu fotoğraf yüklenemedi.", "Tekrar dene", "Fotoğraflar"],
  zh: ["正在加载照片…", "这张照片无法加载。", "重试", "照片"],
  fr: ["Chargement de la photo…", "Cette photo n’a pas pu être chargée.", "Réessayer", "Photographies"],
  es: ["Cargando fotografía…", "No se pudo cargar esta fotografía.", "Reintentar", "Fotografías"],
  de: ["Foto wird geladen…", "Dieses Foto konnte nicht geladen werden.", "Erneut versuchen", "Fotografien"],
  ja: ["写真を読み込み中…", "写真を読み込めませんでした。", "再試行", "写真"],
  ko: ["사진을 불러오는 중…", "사진을 불러오지 못했습니다.", "다시 시도", "사진"],
};

// Reuse decoded photographs across openings and language changes. Failed loads
// are evicted so retrying never reuses a rejected promise.
const photographs = new Map();
function load(photo, priority = "high") {
  const key = photo.webp || photo.src;
  if (photographs.has(key)) {
    const cached = photographs.get(key);
    if (priority === "high") cached.image.fetchPriority = "high";
    return cached.promise;
  }
  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = priority;
  const promise = (async () => {
    image.src = projectPath(photo.webp || photo.src);
    try {
      await image.decode();
    } catch (error) {
      if (!photo.webp || photo.webp === photo.src) throw error;
      image.src = projectPath(photo.src);
      await image.decode();
    }
    return image;
  })().catch((error) => {
    photographs.delete(key);
    throw error;
  });
  photographs.set(key, { image, promise });
  return promise;
}

export function wirePhotos(d) {
  const [loading, failure, retry, title] =
    messages[d.locale.split("-")[0]] || messages.en;
  document.querySelectorAll("[data-photo]").forEach((button) => {
    button.addEventListener("click", () => {
      let index = +button.dataset.photo;
      let version = 0;
      const count = d.photos.length;
      const dialog = document.createElement("dialog");
      const copy = controls(d);
      dialog.className = "photo-dialog";
      dialog.setAttribute("aria-label", title);
      dialog.innerHTML = `<div class="dialog-controls"><button data-prev aria-label="${copy.previous}">‹</button><button data-close aria-label="${copy.close}">×</button><button data-next aria-label="${copy.next}">›</button></div><div class="photo-frame" aria-busy="true"><img hidden><p class="photo-caption" hidden></p></div><div class="photo-status"><p role="status"></p><button data-retry hidden>${retry}</button></div>`;
      const frame = dialog.querySelector(".photo-frame");
      const caption = dialog.querySelector(".photo-caption");
      const status = dialog.querySelector(".photo-status");
      const message = status.querySelector("p");
      const retryButton = status.querySelector("button");
      const update = async () => {
        const request = ++version;
        const photo = d.photos[index];
        frame.setAttribute("aria-busy", "true");
        status.hidden = false;
        retryButton.hidden = true;
        message.textContent = loading;
        try {
          const decoded = await load(photo);
          if (request !== version || !dialog.open) return;
          // Swap the decoded image and its caption together. A slow request
          // must never show the previous photograph under the next caption.
          const image = decoded;
          image.alt = photo.alt;
          image.hidden = false;
          frame.querySelector("img").replaceWith(image);
          caption.textContent = photo.caption || photo.alt;
          caption.hidden = false;
          status.hidden = true;
          const connection = navigator.connection;
          if (!connection?.saveData && !/^(slow-)?2g$/.test(connection?.effectiveType)) {
            for (const neighbor of [(index + 1) % count, (index + count - 1) % count])
              load(d.photos[neighbor], "low").catch(() => {});
          }
        } catch {
          if (request !== version || !dialog.open) return;
          message.textContent = failure;
          retryButton.hidden = false;
        } finally {
          if (request === version) frame.setAttribute("aria-busy", "false");
        }
      };
      const move = (step) => {
        index = (index + step + count) % count;
        update();
      };
      dialog.querySelector("[data-prev]").onclick = () => move(-1);
      dialog.querySelector("[data-next]").onclick = () => move(1);
      retryButton.onclick = update;
      dialog.querySelector("[data-close]").onclick = () => dialog.close();
      dialog.onclose = () => {
        version++;
        dialog.remove();
        button.focus();
      };
      dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      });
      document.body.append(dialog);
      dialog.showModal();
      update();
    });
  });
}
