import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { apiResponseToCharacterFull, CharacterFull, CharacterFullApiData } from "./characterFull.ts";
import { CareerClass, StatusTier } from "@/services/wh/content/career.ts";
import { AttributeName } from "@/services/wh/core/attributes.ts";
import {
  AmmoGroup,
  ArmourGroup,
  ArmourLocation,
  Availability,
  CarryType,
  ItemType,
  MeleeGroup,
  MeleeReach,
  RangedGroup,
  WeaponHands,
} from "@/services/wh/content/item.ts";
import { ItemPropertyType } from "@/services/wh/content/itemproperty.ts";
import { expect, test } from "vitest";
import { CharacterApiResponse } from "@/services/wh/core/api.ts";
import { Visibility } from "@/services/wh/core/entity.ts";
import { SpellLabel, SpellType } from "@/services/wh/content/spell.ts";

const characterFullApiData: CharacterFullApiData = {
  edition: "4e",
  name: "charDisplay",
  species: SpeciesWithRegion.WoodElfDefault,
  fate: 1,
  fortune: 2,
  resilience: 3,
  resolve: 4,
  brass: 12,
  silver: 5,
  gold: 1,
  spentExp: 1000,
  currentExp: 230,
  careerTicks: 0,
  allow4e: false,
  starSign: null,
  status: 1,
  standing: 2,
  description: "character display",
  notes: "asd",
  careerPath: [
    {
      number: 1,
      wh: {
        id: "id1",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "career_1",
            description: "",
            species: [],
            source: {},
            class: CareerClass.Academic,
            level1: {
              exists: true,
              name: "career_1_level_1",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level2: {
              exists: true,
              name: "career_2_level_2",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level3: {
              exists: true,
              name: "career_3_level_3",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level4: {
              exists: true,
              name: "career_4_level_4",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level5: {
              exists: false,
              name: "",
              status: StatusTier.Brass,
              standing: 0,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
          },
        },
      },
    },
    {
      number: 2,
      wh: {
        id: "id2",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "career_2",
            description: "",
            species: [],
            source: {},
            class: CareerClass.Courtier,
            level1: {
              exists: true,
              name: "career_2_level_1",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level2: {
              exists: true,
              name: "career_2_level_2",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level3: {
              exists: true,
              name: "career_2_level_3",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level4: {
              exists: true,
              name: "career_2_level_4",
              status: StatusTier.Gold,
              standing: 1,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
            level5: {
              exists: false,
              name: "",
              status: StatusTier.Brass,
              standing: 0,
              skills: [],
              talents: [],
              attributes: [],
              items: "",
              trappings: [],
              money: [],
            },
          },
        },
      },
    },
  ],
  career: {
    number: 3,
    wh: {
      id: "id3",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "career_3",
          class: CareerClass.Peasant,
          description: "",
          species: [],
          source: {},
          level1: {
            exists: true,
            name: "career_3_level_1",
            status: StatusTier.Gold,
            standing: 1,
            skills: [],
            talents: [],
            attributes: [],
            items: "",
            trappings: [],
            money: [],
          },
          level2: {
            exists: true,
            name: "career_3_level_2",
            status: StatusTier.Gold,
            standing: 1,
            skills: [],
            talents: [],
            attributes: [],
            items: "",
            trappings: [],
            money: [],
          },
          level3: {
            exists: true,
            name: "career_3_level_3",
            status: StatusTier.Gold,
            standing: 1,
            skills: [],
            talents: [],
            attributes: [],
            items: "",
            trappings: [],
            money: [],
          },
          level4: {
            exists: true,
            name: "career_3_level_4",
            status: StatusTier.Gold,
            standing: 1,
            skills: [],
            talents: [],
            attributes: [],
            items: "",
            trappings: [],
            money: [],
          },
          level5: {
            exists: false,
            name: "",
            status: StatusTier.Brass,
            standing: 0,
            skills: [],
            talents: [],
            attributes: [],
            items: "",
            trappings: [],
            money: [],
          },
        },
      },
    },
  },
  baseAttributes: { WS: 40, BS: 40, S: 30, T: 25, I: 50, Ag: 35, Dex: 50, Int: 35, WP: 35, Fel: 25 },
  attributeAdvances: { WS: 1, BS: 2, S: 3, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
  skills: [
    {
      wh: {
        id: "id4",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "basic",
            isGroup: true,
            attribute: 3,
            type: 0,
            description: "",
            displayZero: true,
            group: [],
            source: {},
          },
        },
      },
      number: 4,
    },
    {
      wh: {
        id: "id5",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "advanced",
            isGroup: false,
            attribute: 1,
            type: 1,
            description: "",
            displayZero: true,
            group: [],
            source: {},
          },
        },
      },
      number: 5,
    },
  ],
  talents: [
    {
      number: 6,
      wh: {
        id: "id6",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "talent_1",
            modifiers: {
              size: 0,
              attributes: { WS: 1, BS: 2, S: 3, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
              movement: 0,
              effects: [],
            },
            description: "",
            tests: "",
            group: [],
            isGroup: false,
            maxRank: 1,
            attribute: AttributeName.Int,
            attribute2: AttributeName.None,
            source: {},
          },
        },
      },
    },
    {
      number: 6,
      wh: {
        id: "id7",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "talent_2",
            modifiers: {
              size: 0,
              attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 1 },
              movement: 0,
              effects: [],
            },
            description: "",
            tests: "",
            group: [],
            isGroup: false,
            maxRank: 1,
            attribute: AttributeName.Int,
            attribute2: AttributeName.None,
            source: {},
          },
        },
      },
    },
    {
      number: 1,
      wh: {
        id: "id8",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "talent_3",
            modifiers: {
              size: -1,
              attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
              movement: 1,
              effects: [],
            },
            description: "",
            tests: "",
            group: [],
            isGroup: false,
            maxRank: 1,
            attribute: AttributeName.Int,
            attribute2: AttributeName.None,
            source: {},
          },
        },
      },
    },
  ],
  equippedItems: [
    {
      number: 1,
      value: "Axe",
      wh: {
        id: "id9",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_1",
            enc: 1.5,
            type: ItemType.Melee,
            melee: {
              group: MeleeGroup.Basic,
              reach: MeleeReach.Short,
              dmg: 2,
              dmgSbMult: 2,
              hands: WeaponHands.OneHanded,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 1, carryType: CarryType.NotCarriableAndNotWearable },
            other: { carryType: CarryType.NotCarriableAndNotWearable },
            properties: [
              {
                wh: {
                  id: "pid1",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_1_property_1",
                      hasValue: true,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "3",
              },
            ],
            runes: [
              {
                number: 1,
                wh: {
                  id: "rune1",
                  ownerId: "owner",
                  editions: { "4e": { name: "Rune1", description: "", applicableTo: [], labels: [], source: {} } },
                },
              },
            ],
            description: "item_1_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
    {
      number: 2,
      value: "",
      wh: {
        id: "id10",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_2",
            enc: 1,
            type: ItemType.Ranged,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              group: RangedGroup.Bow,
              rng: 10,
              rngSbMult: 1.5,
              dmg: 2,
              dmgSbMult: 1.2,
              hands: WeaponHands.TwoHanded,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 1, carryType: CarryType.NotCarriableAndNotWearable },
            other: { carryType: CarryType.NotCarriableAndNotWearable },
            properties: [
              {
                wh: {
                  id: "pid2",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_2_property_1",
                      hasValue: false,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "",
              },
              {
                wh: {
                  id: "pid3",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_2_property_2",
                      hasValue: false,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "",
              },
            ],
            runes: [],
            description: "item_2_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
    {
      number: 3,
      value: "",
      wh: {
        id: "id11",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_3",
            enc: 0.5,
            type: ItemType.Ammunition,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { group: AmmoGroup.Bow, dmg: 1, rng: 5, rngMult: 1.3 },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 1, carryType: CarryType.NotCarriableAndNotWearable },
            other: { carryType: CarryType.NotCarriableAndNotWearable },
            properties: [],
            runes: [],
            description: "item_3_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
    {
      number: 3,
      value: "",
      wh: {
        id: "id12",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_4",
            enc: 2,
            type: ItemType.Armour,
            melee: {
              group: MeleeGroup.Basic,
              reach: MeleeReach.Short,
              dmg: 2,
              dmgSbMult: 2,
              hands: WeaponHands.OneHanded,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: {
              group: ArmourGroup.BoiledLeather,
              points: 2,
              location: [ArmourLocation.Body, ArmourLocation.Head],
            },
            grimoire: { spells: [] },
            container: { capacity: 1, carryType: CarryType.NotCarriableAndNotWearable },
            other: { carryType: CarryType.NotCarriableAndNotWearable },
            properties: [
              {
                wh: {
                  id: "pid4",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_4_property_1",
                      hasValue: false,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "",
              },
            ],
            runes: [],
            description: "item_4_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
  ],
  carriedItems: [
    {
      number: 1,
      value: "",
      wh: {
        id: "id13",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_5",
            enc: 2,
            type: ItemType.Container,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 2, carryType: 0 },
            other: { carryType: CarryType.NotCarriableAndNotWearable },
            properties: [
              {
                wh: {
                  id: "pid5",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_5_property_1",
                      hasValue: false,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "",
              },
              {
                wh: {
                  id: "pid6",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "item_5_property_2",
                      hasValue: false,
                      description: "",
                      type: ItemPropertyType.Quality,
                      applicableTo: [],
                      source: {},
                    },
                  },
                },
                value: "",
              },
            ],
            runes: [],
            description: "item_5_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
    {
      number: 2,
      value: "",
      wh: {
        id: "id14",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_6",
            enc: 0,
            type: ItemType.Other,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 0, carryType: 0 },
            other: { carryType: 1 },
            properties: [],
            runes: [],
            description: "item_6_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
    {
      number: 1,
      value: "",
      wh: {
        id: "id14a",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "spellbook",
            enc: 1,
            type: ItemType.Grimoire,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: {
              spells: [
                {
                  id: "sid1",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "spellbook_spell_1",
                      range: "spellbook_spell_1_range",
                      target: "spellbook_spell_1_target",
                      duration: "spellbook_spell_1_duration",
                      description: "spellbook_spell_1_desc",
                      classification: {
                        type: SpellType.SpellTypeLore,
                        labels: [SpellLabel.SpellLabelFire, SpellLabel.SpellLabelHeavens],
                      },
                      cn: 1,
                      source: {},
                    },
                  },
                },
                {
                  id: "sid2",
                  ownerId: "owner",
                  editions: {
                    "4e": {
                      name: "spellbook_spell_2",
                      range: "spellbook_spell_2_range",
                      target: "spellbook_spell_2_target",
                      duration: "spellbook_spell_2_duration",
                      description: "spellbook_spell_2_desc",
                      classification: {
                        type: SpellType.SpellTypeLore,
                        labels: [SpellLabel.SpellLabelFire],
                      },
                      cn: 2,
                      source: {},
                    },
                  },
                },
              ],
            },
            container: { capacity: 0, carryType: 0 },
            other: { carryType: 0 },
            properties: [],
            runes: [],
            description: "spellbook_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
  ],
  storedItems: [
    {
      number: 5,
      value: "",
      wh: {
        id: "id15",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "item_7",
            enc: 7,
            type: ItemType.Other,
            melee: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              reach: MeleeReach.Personal,
              group: MeleeGroup.Basic,
            },
            ranged: {
              hands: WeaponHands.OneHanded,
              dmg: 0,
              dmgSbMult: 0,
              rng: 0,
              rngSbMult: 0,
              group: RangedGroup.Bow,
            },
            ammunition: { dmg: 0, rng: 0, rngMult: 0, group: AmmoGroup.Bow },
            armour: { points: 0, location: [], group: ArmourGroup.SoftLeather },
            grimoire: { spells: [] },
            container: { capacity: 0, carryType: 0 },
            other: { carryType: 2 },
            properties: [],
            runes: [],
            description: "item_7_desc",
            price: 0,
            availability: Availability.Common,
            source: {},
          },
        },
      },
    },
  ],
  spells: [
    {
      id: "id16",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "spell_1",
          range: "spell_1_range",
          target: "spell_1_target",
          duration: "spell_1_duration",
          description: "spell_1_desc",
          classification: {
            type: SpellType.SpellTypeLore,
            labels: [SpellLabel.SpellLabelFire],
          },
          cn: 1,
          source: {},
        },
      },
    },
    {
      id: "id17",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "spell_2",
          range: "spell_2_range",
          target: "spell_2_target",
          duration: "spell_2_duration",
          description: "spell_2_desc",
          classification: {
            type: SpellType.SpellTypeLore,
            labels: [SpellLabel.SpellLabelFire],
          },
          cn: 2,
          source: {},
        },
      },
    },
  ],
  prayers: [
    {
      id: "id16a",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "prayer_1",
          range: "prayer_1_range",
          target: "prayer_1_target",
          duration: "prayer_1_duration",
          description: "prayer_1_desc",
          source: {},
        },
      },
    },
    {
      id: "id17a",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "prayer_2",
          range: "prayer_2_range",
          target: "prayer_2_target",
          duration: "prayer_2_duration",
          description: "prayer_2_desc",
          source: {},
        },
      },
    },
  ],
  sin: 1,
  corruption: 2,
  mutations: [
    {
      id: "id18",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "mut_1",
          type: 0,
          description: "mut_1_desc",
          modifiers: {
            size: -1,
            attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 2, WP: 2, Fel: 2 },
            movement: 1,
            effects: [],
          },
          source: {},
        },
      },
    },
    {
      id: "id19",
      ownerId: "owner",
      editions: {
        "4e": {
          name: "mut_2",
          type: 1,
          description: "mut_2_desc",
          modifiers: {
            size: 1,
            attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
            movement: 0,
            effects: [],
          },
          source: {},
        },
      },
    },
  ],
  traits: [
    {
      wh: {
        id: "idT18",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "trait_1",
            hasValue: true,
            description: "trait_1_desc",
            modifiers: {
              size: -1,
              attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 2, WP: 2, Fel: 2 },
              movement: 1,
              effects: [],
            },
            source: {},
          },
        },
      },
      value: "8",
    },
    {
      wh: {
        id: "idT18",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "trait_1",
            hasValue: true,
            description: "trait_1_desc",
            modifiers: {
              size: -1,
              attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 2, WP: 2, Fel: 2 },
              movement: 1,
              effects: [],
            },
            source: {},
          },
        },
      },
      value: "Elves",
    },
    {
      wh: {
        id: "idT19",
        ownerId: "owner",
        editions: {
          "4e": {
            name: "trait_2",
            hasValue: false,
            description: "trait_2_desc",
            modifiers: {
              size: 1,
              attributes: { WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
              movement: 0,
              effects: [],
            },
            source: {},
          },
        },
      },
      value: "",
    },
  ],
};

const characterFullApiResponse: CharacterApiResponse<CharacterFullApiData> = {
  id: "id",
  ownerId: "owner",
  modifiedOn: "2026-10-11T10:00:00Z",
  visibility: Visibility.Shared,
  object: characterFullApiData,
};

const characterFull = {
  id: "id",
  edition: "4e",
  name: "charDisplay",
  species: "Wood Elf",
  starSign: "",
  size: "Small",
  fate: 1,
  fortune: 2,
  resilience: 3,
  resolve: 4,
  brass: 12,
  silver: 5,
  gold: 1,
  spentExp: 1000,
  currentExp: 230,
  totalExp: 1230,
  careerTicks: 0,
  allow4e: false,
  status: "Silver",
  standing: 2,
  description: "character display",
  notes: "asd",
  sin: 1,
  corruption: 2,
  visibility: Visibility.Shared,
  ownerId: "owner",
  currentCareer: {
    id: "id3",
    name: "career_3 3",
    levelName: "career_3_level_3",
    className: "Peasant",
  },
  pastCareers: [
    {
      id: "id1",
      name: "career_1 1",
      levelName: "career_1_level_1",
      className: "Academic",
    },
    {
      id: "id2",
      name: "career_2 2",
      levelName: "career_2_level_2",
      className: "Courtier",
    },
  ],
  baseAttributes: { WS: 40, BS: 40, S: 30, T: 25, I: 50, Ag: 35, Dex: 50, Int: 35, WP: 35, Fel: 25 },
  attributeAdvances: { WS: 1, BS: 2, S: 3, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
  otherAttributes: { WS: 6, BS: 12, S: 18, T: 0, I: 0, Ag: 0, Dex: 0, Int: 4, WP: 4, Fel: 10 },
  attributes: { WS: 47, BS: 54, S: 51, T: 25, I: 50, Ag: 35, Dex: 50, Int: 39, WP: 39, Fel: 35 },
  movement: 8,
  walk: 16,
  run: 32,
  wounds: 7,
  talents: [
    { name: "talent_1", rank: 6, id: "id6" },
    { name: "talent_2", rank: 6, id: "id7" },
    { name: "talent_3", rank: 1, id: "id8" },
  ],
  basicSkills: [
    {
      id: "id4",
      name: "basic (Any)",
      attributeName: "S",
      attributeValue: 51,
      advances: 4,
      skill: 55,
    },
  ],
  languageSkills: [],
  ignored4eModifiers: [],
  advancedSkills: [
    {
      id: "id5",
      name: "advanced",
      attributeName: "WS",
      attributeValue: 47,
      advances: 5,
      skill: 52,
    },
  ],
  equippedArmor: [
    {
      id: "id12",
      name: "item_4",
      enc: 2,
      qualitiesFlaws: [{ id: "pid4", name: "item_4_property_1" }],
      runes: [],
      number: 3,
      description: "item_4_desc",
      type: "Armour",
      group: "Boiled leather",
      locations: ["Body", "Head"],
      ap: 2,
    },
  ],
  equippedWeapon: [
    {
      id: "id9",
      name: "item_1 (Axe)",
      enc: 1.5,
      qualitiesFlaws: [{ id: "pid1", name: "item_1_property_1 (3)" }],
      runes: [{ name: "Rune1", id: "rune1", number: 1 }],
      number: 1,
      description: "item_1_desc",
      type: "Melee",
      group: "Basic",
      rng: "Short",
      dmg: "12",
    },
    {
      id: "id10",
      name: "item_2",
      enc: 1,
      qualitiesFlaws: [
        {
          id: "pid2",
          name: "item_2_property_1",
        },
        {
          id: "pid3",
          name: "item_2_property_2",
        },
      ],
      runes: [],
      number: 2,
      description: "item_2_desc",
      type: "Ranged",
      group: "Bow",
      rng: "17.5",
      dmg: "8",
    },
    {
      id: "id11",
      name: "item_3",
      enc: 0.5,
      qualitiesFlaws: [],
      runes: [],
      number: 3,
      description: "item_3_desc",
      type: "Ammunition",
      group: "Bow",
      rng: "Weapon x1.3+5",
      dmg: "Weapon+1",
    },
  ],
  equippedOther: [],
  carried: [
    {
      id: "id13",
      name: "item_5",
      enc: 2,
      qualitiesFlaws: [
        { id: "pid5", name: "item_5_property_1" },
        { id: "pid6", name: "item_5_property_2" },
      ],
      runes: [],
      number: 1,
      description: "(Capacity 2) item_5_desc",
      type: "Container",
    },
    {
      id: "id14",
      name: "item_6",
      enc: 0,
      qualitiesFlaws: [],
      runes: [],
      number: 2,
      description: "item_6_desc",
      type: "Other",
    },
    {
      id: "id14a",
      number: 1,
      name: "spellbook",
      enc: 1,
      qualitiesFlaws: [],
      runes: [],
      description: "spellbook_desc",
      type: "Grimoire",
      spells: [
        {
          id: "sid1",
          name: "spellbook_spell_1",
          range: "spellbook_spell_1_range",
          target: "spellbook_spell_1_target",
          duration: "spellbook_spell_1_duration",
          description: "spellbook_spell_1_desc",
          cn: 1,
        },
        {
          id: "sid2",
          name: "spellbook_spell_2",
          range: "spellbook_spell_2_range",
          target: "spellbook_spell_2_target",
          duration: "spellbook_spell_2_duration",
          description: "spellbook_spell_2_desc",
          cn: 2,
        },
      ],
    },
  ],
  stored: [
    {
      id: "id15",
      name: "item_7",
      enc: 7,
      qualitiesFlaws: [],
      runes: [],
      number: 5,
      description: "item_7_desc",
      type: "Other",
    },
  ],
  spells: [
    {
      id: "id16",
      name: "spell_1",
      range: "spell_1_range",
      target: "spell_1_target",
      duration: "spell_1_duration",
      description: "spell_1_desc",
      cn: 1,
    },
    {
      id: "id17",
      name: "spell_2",
      range: "spell_2_range",
      target: "spell_2_target",
      duration: "spell_2_duration",
      description: "spell_2_desc",
      cn: 2,
    },
  ],
  prayers: [
    {
      id: "id16a",
      name: "prayer_1",
      range: "prayer_1_range",
      target: "prayer_1_target",
      duration: "prayer_1_duration",
      description: "prayer_1_desc",
    },
    {
      id: "id17a",
      name: "prayer_2",
      range: "prayer_2_range",
      target: "prayer_2_target",
      duration: "prayer_2_duration",
      description: "prayer_2_desc",
    },
  ],
  traits: [
    { id: "idT18", name: "trait_1 (8)", description: "trait_1_desc" },
    { id: "idT18", name: "trait_1 (Elves)", description: "trait_1_desc" },
    { id: "idT19", name: "trait_2", description: "trait_2_desc" },
  ],
  mutations: [
    { id: "id18", name: "mut_1", type: "Physical", description: "mut_1_desc" },
    { id: "id19", name: "mut_2", type: "Mental", description: "mut_2_desc" },
  ],
  encWeapon: 5,
  encArmor: 3,
  encOther: 0,
  encCarried: 2,
  encInContainers: 1,
  encContainerCapacity: 2,
  encTotal: 10,
  encMax: 7,
} as CharacterFull;

test("apiResponseToCharacterFull returns expected item", () => {
  expect(apiResponseToCharacterFull(characterFullApiResponse)).toMatchObject(characterFull);
});

test("apiResponseToCharacterFull of a 5e character with 4e content counts 4e trappings and ignores 4e modifiers", () => {
  const data5e: CharacterFullApiData = { ...characterFullApiData, edition: "5e", allow4e: true };
  const full = apiResponseToCharacterFull({ ...characterFullApiResponse, object: data5e });

  // All content in the fixture is 4e-only: talent, trait and mutation modifiers are not applied...
  expect(full.otherAttributes).toEqual({ WS: 0, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 });
  expect(full.ignored4eModifiers).toEqual(expect.arrayContaining(["talent_1", "talent_2", "talent_3"]));
  // ...trappings count as usual...
  expect([full.encWeapon, full.encArmor, full.encOther, full.encCarried]).toEqual([
    characterFull.encWeapon,
    characterFull.encArmor,
    characterFull.encOther,
    characterFull.encCarried,
  ]);
  // ...and 4e content is marked.
  expect(full.talents.map((x) => x.name)).toEqual(["talent_1 (4e)", "talent_2 (4e)", "talent_3 (4e)"]);
});

test("apiResponseToCharacterFull of a character with a star sign", () => {
  const witch = { WS: 0, BS: 0, S: -5, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 };
  const withStarSign: CharacterFullApiData = {
    ...characterFullApiData,
    starSign: { id: "witchling-star-witch", name: "The Witchling Star", outcomeName: "Witch!", attributes: witch },
  };
  const full = apiResponseToCharacterFull({ ...characterFullApiResponse, object: withStarSign });

  expect(full.starSign).toEqual("The Witchling Star (Witch!)");
  expect(full.otherAttributes.S).toEqual(characterFull.otherAttributes.S - 5);
  expect(full.attributes.S).toEqual(characterFull.attributes.S - 5);
});

test("apiResponseToCharacterFull of a character without a current career", () => {
  const withoutCareer: CharacterFullApiData = { ...characterFullApiData, career: undefined };
  const full = apiResponseToCharacterFull({ ...characterFullApiResponse, object: withoutCareer });

  expect(full.currentCareer).toBeUndefined();
  expect(full.pastCareers).toEqual(characterFull.pastCareers);
});
