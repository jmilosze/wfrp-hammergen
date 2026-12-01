# Functional issues

What users can do and how values are calculated: rules, the generator, characters and content. Rules and the next free ID are in [README.md](README.md).

## Bugs

### HG-65 Misnamed Gromril helms
Data · 2026-10-29

The public 4e Gromril helms have confusing names: "Gromril Helm " (`652012db49960d0001346eb5`, trailing space) and "Gromril Helm  - v2" (`6520142249960d0001346eb7`), both Middenheim p. 71, are open helms by their description ("Gromil Open Helm"), while the Dwarf Player's Guide's closed helm (p. 93) is "Gromril Gromril Helm - v3" (`671811a949960d0001f45743`) next to its "Gromril Open Helm". Rename them so the name says which helm it is (e.g. the Dwarf Player's Guide one "Gromril Helm"), and decide whether the two Middenheim documents are duplicates to merge. HG-59 career trappings refer to the Dwarf Player's Guide helm by its id, so a rename doesn't affect them once migrated; before that, the HG-59 mapping (`GROMRIL_HELM` in `db/data/hg-59/supp_map.py`) uses the current name.

### HG-73 Wrong level 4 names of two 4e careers
Data · 2026-11-13

Found while checking HG-59 against the books. Shaman (Winds of Magic p. 141) has level 4 "New level 4"; the book calls it Shaman Lord. Oracle (Lustria p. 197) has level 4 "Will the Old Ones"; the book calls it Speaker of Truth. Rename both levels in all environments.

### HG-30 Content list misses an edition switch during loading
Frontend · 2026-10-15

`useWhList.loadWhList` (`composables/whList.ts`) returns at once while a load is running, so switching edition while a list loads keeps the old edition's list. A failed load also leaves `apiError` set after a later successful load.

## Features

### HG-1 Read-only public links for your own characters and content
Feature · 2026-10-06

Let a user share a character or custom content (careers, items, …) with anyone through a link, e.g. posted on Discord, without the viewer needing an account or edit rights. Today content is private, shared with linked users, or public (admin only). Needs a per-document "anyone with the link can view" option and view pages that work when logged out; a character also needs the content it references to be readable.

### HG-3 4e supplement content in 5e
Feature · 2026-10-10

Check how 4e supplement careers, species and qualities map to 5e (5e rulebook appendix on compatibility) and whether some should get 5e versions. Today 5e characters can use them through "Allow 4e content". Rule for adding 5e versions: link (add a 5e variant to the 4e document) only when the match is clearly 1-to-1; otherwise create a new 5e-only document.

### HG-76 4e careers in 5e generated and guided characters
Frontend · 2026-12-01

The 5e generator and guided creation use 5e content only, even when the character allows 4e content. Let them offer 4e careers that have no 5e version (113 public ones, 110 with a level 1; Gnome- and Ogre-only careers drop out by species) when Allow 4e content is on. 4e careers can only be chosen: the career table roll stays 5e, so they never get the roll bonus. The 5e rules (characteristics, skill Advances, talents, levels 2–4, tracker ticks, XP) work on 4e careers unchanged. To do (local snapshot counts, 2026-12-01):
- The built character must keep `allow4e`: `generateCharacter5e` and `buildCharacter5e` make a new character with it off, and the result replaces the sheet. This is already a bug: ticking Allow 4e on a new character and then generating unticks it.
- The Allow 4e checkbox is on the sheet, below the Quick start strip, and hidden while guided creation is open. Proposed: the same one-way checkbox (with its confirmation) beside the generator's career select and in the guided career step, setting the same flag.
- Pass the 5e content plus 4e content that has no 5e version (`withAllowed`) for careers, skills, talents and items, and wait for the 4e lists to load. Today `rollCareerTrappings` silently drops trappings that aren't in the list (154 entries of 43 4e-only items in 45 careers); 4e-only talents (50, in 49 careers, e.g. Tireless, Crew Commander) and skills (37, in 38 careers) would show as ids and have no max rank.
- Resolve group skills and talents from 5e content only. From the combined lists, 5e careers and species would get 4e-only specialisations: Sail gains 18 ships, Melee gains Parry, Perform gains Card Tricks.
- Mark 4e careers in the career selects (4e "Sailor" and 5e "Sailor" share a name).
- Seafarer: 9 of these careers are class Seafarer, which has no class trappings in `generationProps5e`. Proposed: none for now.
- Known quirks that stay: 4e "X or Y" skills (e.g. "Lore - Local or Politics", "Melee - Basic or Two-Handed") come as 4e skills; modifiers of 4e talents are not applied (the sheet warns).
- Update the 5e generator help ("using 5e content only"), the comments in `EditCharacter5e.vue`, `docs/architecture.md` and the Updates page.

### HG-75 5e variants for Temple of Spite content
Feature · 2026-11-17

The 8 Sep 2026 edition of Temple of Spite (`books/4ed/Warhammer_Fantasy_Roleplay_Temple_of_Spite.pdf`) is the 5e version of the book; the 19 Feb 2026 edition (`TOS_Book_260219.pdf`) stays the 4e reference. Hammergen's 48 public documents from it (source 42: 24 spells, 2 talents, 16 items, 4 traits, 2 qualities) are 4e variants from the February edition. Add 5e variants from the September edition (via `import_5e.py`, following HG-3's linking rule), and replace the existing 5e variants of the poisons, Barvalk, Hushalta, Black Lotus, Many Heads and Mark of Slaanesh, which are copies of the 4e text. The differences between the editions are listed in `docs/Temple_of_Spite_changelog_260219_to_260908.md`.

### HG-6 Career income skill in the editor
Feature · 2026-09-30

Careers have an `incomeSkill` (skill id, both editions); the API checks it is a level 1 skill, but there is no UI to set it and existing careers have none. Add it to the career editor, and consider making it required for 5e careers.

### HG-9 More rules automation (XP accounting, validation)
Feature · 2026-10-07

Today only sheet values are calculated; current/spent XP are typed-in numbers (XP costs are used only by the generator), and nothing checks career access, spell XP or exclusive talents. Possible next steps: XP accounting when buying advances, then validation.

### HG-16 Group skills and talents inside other groups
Frontend + Data · 2026-10-05

Allow a group to belong to another group (e.g. *Lore - Local* in *Lore*, *Secret Signs - Knight* in *Secret Signs*). The skill and talent editors currently clear and hide the group field for groups. Character generation (career skills/talents given as a group, random picks) and the character editor must then resolve a group to the members of its sub-groups too.

### HG-27 Current Wounds on the character
Feature · 2026-10-14

The character only has its maximum Wounds, calculated from the characteristics, size and Hardy. Add the current Wounds (what is left after damage, counting down to 0) to the character model, editable in the editor and shown on the sheet next to the maximum, as the paper sheet's Current Wounds box. Decide how it behaves when the maximum changes (e.g. capped at the new maximum).

### HG-36 Gnome and Ogre characters in 5e
Frontend + Backend + Data · 2026-10-16

5e characters can only be Human, Dwarf, Halfling, High Elf or Wood Elf. The 5e rulebook has Gnome and Ogre only as Bestiary profiles (p. 323–324), and suggests building player characters from such species by giving them a career (p. 318). Allow both species for 5e characters (species values, species skills/talents/Fate/Fortune in `generationProps5e`, the generator). For now they may only take careers from the 5e rulebook, not 4e supplement careers. Open: which careers are allowed (e.g. tick Gnome/Ogre on the chosen 5e careers), and how to handle the Ogre's Size (Large) beyond the Wounds multiplier already modelled (e.g. weapons, armour, encumbrance, movement).

### HG-74 Migrate the old per-trade 4e trappings
Data · 2026-11-16

The 20 public per-trade 4e trappings ("Trade Tools - …", "Workshop - …", "Library - Magic") are replaced by the generic Trade Tools, Workshop and Holding with the trade as note (HG-40, HG-59; their 5e variants were removed on 2026-10-25, HG-60). No public career refers to them any more, but 459 characters of 214 users still have them (675 entries in the local snapshot, 2026-11-16). Migrate those character entries to the generic trapping with the trade as value (keeping number, place and any existing note), then delete the 20 documents. Writes to users' characters: plan it first, back up production.

### HG-52 Rune Axe for the 5e Daemon Slayer
Data · 2026-10-19

The 5e Daemon Slayer (Slayer 4) has a "Rune Axe" as a career trapping; HG-40 gave it as Magic Item ("Rune Axe") for now, because 5e has no runes yet (82 public runes, all 4e only) and the 5e rulebook doesn't describe the axe further. Trappings can carry runes (`runes` on an item), so a proper version would be a 5e trapping based on Axe with a rune once 5e runes exist (from a 5e supplement, or 4e runes given 5e variants), or a plain "Rune Axe" trapping with its own description. Then give the career that trapping instead.

### HG-66 Dwarf trapping swaps in the Dwarf careers
Data · 2026-10-29

The Dwarf Player's Guide (p. 51) lets a Dwarf swap career trappings that suit Dwarfs badly: a Hand Weapon for a Dwarf Axe or Dwarf Warhammer; a Cavalry, Fencing or Parry weapon for a Shield or a Pistol with ammunition; a bow and its ammunition for a Dwarf Crossbow or Dwarf Handgun with ammunition; a Riding Horse or warhorse for full plate armour and a helm. The weapon skill specialisations may be swapped to match. Apply this only to the public 4e careers that are Dwarf versions (the "Dwarf …" and "Slayer - …" variants and the Dwarf Player's Guide careers), not to the general careers: add the swaps as further options of the trapping's entry. From the HG-59 mapping (2026-10-29):

- Light Warhorse with Saddle and Harness (level 4 of Dwarf Artillerist - Guild Engineer, Dwarf Artillerist - Outcast Engineer, Dwarf Handgunner - Thunderer and the three Dwarf Soldiers): add Breastplate, Bracers, Plate Leggings, Helm (full plate as in HG-59 S4).
- Hand Weapon: Thane 1 and 2 (already Dwarf Axe / Dwarf Hammer options), Slayer 1 of the three Slayer variants (Hand Weapon ("Axe")), Dwarf Miner - Lodefinder 2 (Hand Weapon ("Pick")), Thane 3 (Hand Weapon (Fine)): add Dwarf Axe / Dwarf Warhammer where they fit; decide whether the Pick and the Chainaxes (Doom Priest 3) count.
- Bow, Longbow, Sword in Dwarf Artillerist - Outcast Engineer 2 ("Weapon (Any)"): add the Dwarf Crossbow and Dwarf Handgun with ammunition, and Shield / Pistol for the Sword if it counts as Fencing.
- Skills: no Dwarf career has a Cavalry, Fencing, Parry or Bow specialisation; Ride - Horse (level 3 of Dwarf Engineer - Guild Engineer, Dwarf Artillerist - Guild Engineer, Dwarf Handgunner - Thunderer) is not covered by the rule.

Batch 1 of HG-59 (Dwarf Soldiers, Slayers, Dwarf Miner) is migrated in all environments, so those levels need a data fix; batch 2 (the Dwarf Player's Guide careers) can take the swaps into its mapping before its migration. Also decide between "Dwarf Hammer" (`6370fb370c40139be515affc`, Archives I p. 92) and "Dwarf Warhammer" (`671aaa2f49960d0001fac3ae`, Dwarf Player's Guide p. 91): the HG-59 mapping gives the Dwarf careers Dwarf Hammer.

### HG-67 Artillery and war vehicles as trappings
Data · 2026-10-29

No public trapping is an artillery piece or a war vehicle (2026-10-29; the closest are hand-held weapons such as Hand Mortar and Doomrocket Launcher). Up in Arms has rules for artillery (cannons, mortars, organ guns, bolt throwers and others), and other books add more (e.g. the Dwarf and High Elf Player's Guides, Sea of Claws for ship guns). Add them as 4e trappings with their book values, and where their rules fit, decide how vehicles (wagons, war wagons, ships) are described. HG-59 gives the Master Artillerist (Artillerist 4 and its Dwarf and High Elf variants) a single generic Artillery Piece ("with Limber") for now; once the specific pieces exist, those levels could offer them as options instead.

### HG-69 Put trappings into specific containers
Frontend + Backend · 2026-10-31

Encumbrance (`services/wh/character/encumbrance.ts`) treats the Carries of all equipped and carried containers as one pool: carried non-container trappings up to the summed Carries count 0 (Packs and Containers, 4e p. 301, 5e p. 308). The player can't say which trapping is in which container, so a halberd "fits" in a pouch, a full sling bag can't be told from an empty backpack, and the sheet can't list a container's contents (as the career trappings' "Sling Bag containing …" do). Let the character assign carried trappings (with quantities) to one of their equipped or carried containers, and count only the assigned Enc, up to each container's Carries; unassigned trappings count fully. Needs a character data change (e.g. a container reference on carried entries), the editor UI to move trappings between containers, the sheet and CSV grouping trappings under their container, and generated characters filling the containers their career gives. Open: containers inside containers (a pouch in a backpack), what happens when a container is removed or its quantity drops, and whether overfilling is blocked or only marked. Validation stays light: no check that an item fits ("common sense" in the rulebooks).

### HG-5 Translated content (e.g. Polish, Spanish)
Feature · 2026-10-10

Not planned yet; keep the content model compatible. Translations would be a per-language overlay of the text fields of a variant (`editions.5e.i18n.pl.name`, …), not extra variants: rules data (numbers, enums, ids) must stay identical across languages. Missing translation falls back to the default language.

### HG-7 5e Ambitions and Appearance fields
Feature · 2026-10-07

The 5e sheet has Ambitions and Appearance; Hammergen uses the description and notes for them for now. Add proper fields if users ask for them.

### HG-37 Skink species for 4e
Frontend + Backend + Data · 2026-10-16

Look into adding Skinks from the 4e *Lustria* supplement as a 4e-only species (species value, species skills/talents in `generationProps`, careers open to them, the generator). The book is not in `books/`, so the rules have to be checked from the owner's copy first.
