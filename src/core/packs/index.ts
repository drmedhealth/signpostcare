import type { Pack } from "../schema";
import { cardiologyPack } from "./cardiology";
import { dermatologyPack } from "./dermatology";
import { entPack } from "./ent";
import { generalPack } from "./general";
import { ophthalmologyPack } from "./ophthalmology";
import { orthopedicsPack } from "./orthopedics";
import { sleepMedicinePack } from "./sleepMedicine";
import { weightManagementPack } from "./weightManagement";
import { gastroenterologyPack } from "./gastroenterology";
import { neurologyPack } from "./neurology";
import { urologyPack } from "./urology";
import { womensHealthPack } from "./womensHealth";
import { mentalHealthPack } from "./mentalHealth";
import { pediatricsPack } from "./pediatrics";
import { lungsPack } from "./lungs";
import { diabetesHormonesPack } from "./diabetesHormones";
import { allergyPack } from "./allergy";
import { dentalPack } from "./dental";
import { urgentCarePack } from "./urgentCare";
import { emergencyCheckPack } from "./emergencyCheck";

export {
  cardiologyPack,
  dermatologyPack,
  entPack,
  generalPack,
  ophthalmologyPack,
  orthopedicsPack,
  sleepMedicinePack,
  weightManagementPack,
  gastroenterologyPack,
  neurologyPack,
  urologyPack,
  womensHealthPack,
  mentalHealthPack,
  pediatricsPack,
  lungsPack,
  diabetesHormonesPack,
  allergyPack,
  dentalPack,
  urgentCarePack,
  emergencyCheckPack,
};

/** The front-door router pack id (routes to a specialty or another pack). */
export const ROUTER_PACK_ID = "general";

/** Every bundled pack, router first. */
export const PACKS: readonly Pack[] = [
  generalPack,
  dermatologyPack,
  weightManagementPack,
  orthopedicsPack,
  cardiologyPack,
  entPack,
  ophthalmologyPack,
  sleepMedicinePack,
  gastroenterologyPack,
  neurologyPack,
  urologyPack,
  womensHealthPack,
  mentalHealthPack,
  pediatricsPack,
  lungsPack,
  diabetesHormonesPack,
  allergyPack,
  dentalPack,
  urgentCarePack,
  emergencyCheckPack,
];

export function getPack(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}
