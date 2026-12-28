import { createPwaController } from "./pwaController";
import { version } from "../../package.json";

export const appVersion = version;
export const pwa = createPwaController(window, { enabled: import.meta.env.PROD, version });
pwa.start();
