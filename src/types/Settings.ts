import type { TemperatureUnit } from "./Weather.ts";

export interface Settings {
  unit: TemperatureUnit;
  /** Id del tema del menú, ver `src/utils/colors.ts`. */
  theme: string;
}
