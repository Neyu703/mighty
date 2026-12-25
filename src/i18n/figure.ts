/** The texts around the animated figure, apart from the large language files. */
import { useLanguage } from "./index";

const TEXTS = {
  en: { motion: "Movement", muscles: "Muscles", play: "Play", pause: "Pause" },
  de: { motion: "Bewegung", muscles: "Muskeln", play: "Abspielen", pause: "Pause" },
};

export const useFigureMessages = () => TEXTS[useLanguage()];
