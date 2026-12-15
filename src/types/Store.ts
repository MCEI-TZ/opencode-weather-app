import type { City } from "./City.ts";
import type { Settings } from "./Settings.ts";

export interface Store {
  defaultCityId: string | null;
  cities: City[];
  settings: Settings;
}
