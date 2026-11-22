import { boot } from "../shared/boot.mjs";
import { render } from "./layout.mjs";
import { setup } from "./dial.mjs";
import { setupNameWater } from "./name-water.mjs";
boot(render, () => {
  const dial = setup();
  const water = setupNameWater(document.querySelector(".name-water"));
  return () => { water(); dial(); };
});
