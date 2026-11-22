import { boot } from "../shared/boot.mjs";
import { render } from "./layout.mjs";
import { setup } from "./dial.mjs";
boot(render, setup);
