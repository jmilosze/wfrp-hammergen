# Functional issues

What users can do and how values are calculated: rules, the generator, characters and content. Rules and the next free ID are in [README.md](README.md).

## Bugs

### HG-65 Misnamed Gromril helms
Data · 2026-10-29

The public 4e Gromril helms have confusing names: "Gromril Helm " (`652012db49960d0001346eb5`, trailing space) and "Gromril Helm  - v2" (`6520142249960d0001346eb7`), both Middenheim p. 71, are open helms by their description ("Gromil Open Helm"), while the Dwarf Player's Guide's closed helm (p. 93) is "Gromril Gromril Helm - v3" (`671811a949960d0001f45743`) next to its "Gromril Open Helm". Rename them so the name says which helm it is (e.g. the Dwarf Player's Guide one "Gromril Helm"), and decide whether the two Middenheim documents are duplicates to merge. HG-59 career trappings refer to the Dwarf Player's Guide helm by its id, so a rename doesn't affect them once migrated; before that, the HG-59 mapping (`GROMRIL_HELM` in `db/data/hg-59/supp_map.py`) uses the current name.

### HG-73 Wrong level 4 names of two 4e careers
Data · 2026-11-13

Found while checking HG-59 against the books. Shaman (Winds of Magic p. 141) has level 4 "New level 4"; the book calls it Shaman Lord. Oracle (Lustria p. 197) has level 4 "Will the Old Ones"; the book calls it Speaker of Truth. Rename both levels in all environments.

### HG-77 Karak Ranger Deadeye misses two skills
Data · 2026-12-04

Found while fixing the 4e group members. The public 4e career "Karak Ranger - v2" (`672b3e8049960d00011c7871`, Dwarf Player's Guide p. 70) has only Intuition and Lore - Engineering or Geology at level 3 (Deadeye); the book also gives Navigation and Track. Add them in all environments.

### HG-78 Double space in "Savant - Local -  Altdorf"
Data · 2026-12-04

The 4e variant of the public talent `5cfbf5dbf85c764dd8a5e90a` is named "Savant - Local -  Altdorf" with two spaces (the 5e variant is fine). Rename it to "Savant - Local - Altdorf" in all environments.

### HG-30 Content list misses an edition switch during loading
Frontend · 2026-10-15

`useWhList.loadWhList` (`composables/whList.ts`) returns at once while a load is running, so switching edition while a list loads keeps the old edition's list. A failed load also leaves `apiError` set after a later successful load.

## Features

### HG-80 4e species for 5e characters that allow 4e content
Frontend + Backend + Data · 2026-12-04

With Allow 4e content, let 5e characters use the 4e species: the 53 regional variants of the five 5e species (e.g. Human (Middenheim), Norse, Halfling clans, Dwarf holds, High Elf kingdoms, Eonir) and Gnome and Ogre. Analysis (2026-12-04):
- Already works for regions: 5e characteristics, Movement and Fate/Fortune look species up by family (`rules5e.ts`, `fate5e.ts`), careers count a region as its species, and description and name generation cover every species.
- API: `character.go` refuses any species but the five for a 5e character; accept the 4e species when `allow4e` is on.
- Sheet: the 5e species box lists `SPECIES_5E` only; with Allow 4e content add a region box (as on the 4e sheet) and Gnome and Ogre.
- Gnome and Ogre have no 5e rules (the 5e book's appendix on 4e material, p. 364, says nothing about species), so these are decisions: characteristics (today 0; 4e values exist, but 5e changed Halfling and Dwarf values), Movement (today 0; 4e: 3 and 6), Fate/Fortune (`getFateFortune5e` throws for them; 4e has Fate/Resilience/extra points, Gnome 2/0/2, Ogre 0/3/1, with no clean formula to 5e), and size (Small and Large are 4e-only talents whose modifiers the 5e sheet doesn't apply, so both would be Average with wrong Wounds).
- Species data: `generationProps5e` has species skills, talents and fluent languages for the five species only; it drives the generator, guided creation, the sheet's Add species skills/talents buttons and the Species marks. The 4e document has all 60 species and regions, in 4e's shape (fluent languages inside the skill list, 4e species talents, 4e-only talents such as Small, Large, Suffused With Ulgu, Ancestral Grudge, Resistance - Poison (Ingested), Vice - Food). Each needs a 5e entry: converted one by one, or the 4e lists taken as they are plus fluent languages.
- Generator and guided creation: the species list follows the same Allow 4e toggle (turning it off drops a 4e species: the generator falls back to Human, guided creation clears the species and later steps); the species roll stays on the 5e table, and species without a column of the career table choose their career, as in 4e guided creation.
- Proposed order: the sheet and the API first (with the rule values decided), the generator and guided creation once the species data exists. Open: all species and regions, or Gnome and Ogre only.

### HG-1 Read-only public links for your own characters and content
Feature · 2026-10-06

Let a user share a character or custom content (careers, items, …) with anyone through a link, e.g. posted on Discord, without the viewer needing an account or edit rights. Today content is private, shared with linked users, or public (admin only). Needs a per-document "anyone with the link can view" option and view pages that work when logged out; a character also needs the content it references to be readable.

### HG-3 4e supplement content in 5e
Feature · 2026-10-10

Check how 4e supplement careers, species and qualities map to 5e (5e rulebook appendix on compatibility) and whether some should get 5e versions. Today 5e characters can use them through "Allow 4e content". Rule for adding 5e versions: link (add a 5e variant to the 4e document) only when the match is clearly 1-to-1; otherwise create a new 5e-only document.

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
