// Generation data (species skills/talents, Random Talents, class trappings, career tables, star signs) served by the
// API per edition.
import { RandomTalents } from "./talents.ts";
import { RollTable } from "./rollTables.ts";
import { AxiosInstance } from "axios";
import { CareerClass } from "@/services/wh/content/career.ts";
import { StarSign } from "@/services/wh/character/starSign.ts";

export interface GenerationProps {
  // By career class; not every class has class trappings.
  classItems: Partial<Record<CareerClass, { equipped: Record<string, string>; carried: Record<string, string> }>>;
  randomTalents: RandomTalents;
  // Not every species has generation data, so lookups may return undefined.
  speciesTalents: Partial<Record<string, string[]>>;
  speciesSkills: Partial<Record<string, string[]>>;
  // The Random Class and Career Table of each species the Species Table gives (ids are careers).
  careerTable: Partial<Record<string, RollTable>>;
  // The Star Sign Table: stored with the 4e data, served with both (5e characters use it with Allow 4e content).
  starSigns: StarSign[];
}

// 5e generation data adds each species' fluent languages (+30 each).
export interface GenerationProps5e extends GenerationProps {
  speciesLanguages: Partial<Record<string, string[]>>;
}

export async function getGenerationProps(axiosInstance: AxiosInstance): Promise<GenerationProps> {
  const { data } = await axiosInstance.get<{ data: GenerationProps }>("/api/wh/generation");
  return data.data;
}

export async function getGenerationProps5e(axiosInstance: AxiosInstance): Promise<GenerationProps5e> {
  const { data } = await axiosInstance.get<{ data: GenerationProps5e }>("/api/wh/generation", {
    params: { edition: "5e" },
  });
  return data.data;
}
