<script setup lang="ts">
import { ref } from "vue";
import { Icon } from "@iconify/vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import TextLink from "@/components/ui/TextLink.vue";
import UpdateEntry from "./UpdateEntry.vue";

// Only the latest updates are drawn at first; the rest is rendered on request.
const showAll = ref(false);
</script>

<template>
  <PageHeader title="Updates" />
  <section>
    <h2 class="mt-6 mb-2 text-2xl font-semibold">2026</h2>
    <UpdateEntry date="8 Dec 2026" title="Star signs">
      <p>
        Characters can now have a star sign, an optional rule of
        <TextLink href="https://cubicle7games.com/wfrp-archives-of-the-empire-ii">
          Archives of the Empire: Volume II
        </TextLink>
        (4th Edition). Pick one on the character sheet, roll it in guided creation (keeping the roll gives 25 XP in 4th
        Edition), or tick Star sign in the generator. The sign's characteristic changes show as their own row, and its
        talent is added as a talent rank. 5th Edition characters can have one when they allow 4e content.
      </p>
    </UpdateEntry>
    <UpdateEntry date="4 Dec 2026" title="4th Edition careers for 5th Edition characters">
      <p>
        The 5th Edition generator and guided creation can now offer Hammergen's 4th Edition careers that have no 5th
        Edition version, such as the Seafarer careers of Sea of Claws. Tick Allow 4e content next to the career choice:
        4e careers are marked (4e), follow the 5e rules and bring their 4e skills, talents and trappings, and the new
        character allows 4e content (once saved, that can't be turned off). Rolling for a career in guided creation
        stays on the 5e table.
      </p>
    </UpdateEntry>
    <UpdateEntry date="1 Dec 2026" title="4th Edition career trappings and guided creation">
      <p>
        4th Edition careers, from the core rulebook and the supplements, now list their trappings and money one by one,
        as 5th Edition careers do: each trapping links to its page, and choices are spelled out as options. Generated 4e
        characters get the trappings and money of every career level up to the one you chose.
      </p>
      <p>
        4th Edition characters can now be created step by step too, following the rulebook's character creation chapter.
        Keeping your rolls for species, career and characteristics earns the bonus XP, which is added to your unspent XP
        for you to spend in the editor. Open a new 4e character and choose Guided in the Quick start strip.
      </p>
    </UpdateEntry>
    <UpdateEntry date="31 Oct 2026" title="Containers lighten your load">
      <p>
        Pouches, sling bags, backpacks and other containers now count towards Encumbrance as the rulebooks say: carried
        trappings that fit in your equipped and carried containers no longer add to your Encumbrance, only the
        containers themselves do. The character editor shows how much of your containers' space is used under
        Encumbrance.
      </p>
    </UpdateEntry>
    <UpdateEntry date="25 Oct 2026" title="Guided character creation">
      <p>
        5th Edition characters can now be created step by step, following the rulebook's character creation chapter.
        Open a new 5e character and choose Guided in the Quick start strip.
      </p>
      <p>Guided creation for 4th Edition will follow.</p>
    </UpdateEntry>
    <UpdateEntry date="23 Oct 2026" title="Career trappings">
      <p>5th Edition careers now come with their trappings, and generated characters get them.</p>
      <ul class="ml-5 list-disc space-y-1.5">
        <li>
          <b>Careers</b> no longer describe their trappings in a block of text: every level now lists its trappings and
          money one by one, each a link to the trapping's page, and choices such as "Bow with 10 Arrows or Pistol with
          10 Shots" are spelled out as options.
        </li>
        <li>
          <b>Generated characters</b> get the trappings and money of every career level up to the one you chose: choices
          are made for you, quantities are rolled and money is added to your coins. Things you can't carry, such as a
          workshop or a servant, go under Stored/Assets, and next-level trappings count towards the Career Advancement
          Tracker.
        </li>
        <li>
          <b>New trappings</b> for what careers give:
          <TextLink routeName="item" :params="{ id: '6ada53182819377735c8e78a' }" sameWindow>Retainer</TextLink> (a
          servant or apprentice),
          <TextLink routeName="item" :params="{ id: '6ada53182819377735c8e785' }" sameWindow>Command</TextLink> (a gang
          or a unit you lead),
          <TextLink routeName="item" :params="{ id: '6ada53182819377735c8e787' }" sameWindow>Holding</TextLink> (a house
          or a library),
          <TextLink routeName="item" :params="{ id: '6ada53182819377735c8e78c' }" sameWindow>Workshop</TextLink>, and
          Fine versions of weapons and clothing. They are in both editions.
        </li>
        <li>
          <b>Your own careers</b> can list trappings the same way; the question mark next to a level's Trappings
          explains how. Trappings written as text stay, but the generator can't use them, so add them as entries if you
          want generated characters to get them.
        </li>
      </ul>
      <p>4th Edition careers keep their trappings as text for now; they will get trappings the same way later on.</p>
    </UpdateEntry>
    <UpdateEntry date="21 Oct 2026">
      <p>
        Character trappings can now have a note of up to 40 characters, for example a Hand Weapon noted as "Axe" or a
        Coach "with a Footman". Use the Note button on a trapping to add or change it; the editor shows the note under
        the trapping's name, and the character sheet and spreadsheet download show it after the name, as in "Hand Weapon
        (Axe)". The same trapping can be listed more than once, each with its own note and quantity, and moving a
        trapping between Equipped, Carried and Stored/Assets keeps its note.
      </p>
      <p>
        In the trappings popup each Add puts a new row on the character, and the popup shows how many rows of a trapping
        you have; quantities are changed in the trappings' rows. On narrow screens a trapping's buttons are gathered in
        a ⋯ menu.
      </p>
      <p>
        Popups for choosing content now have their checkboxes on the right, and rows with an Add button add when clicked
        anywhere. In the content editors, a source's page notes are typed in the Sources table, as qualities and flaws
        are.
      </p>
    </UpdateEntry>
    <UpdateEntry date="15 Oct 2026">
      <p>
        Hammergen has a refreshed look. Editors are laid out like a paper character sheet, with clearer section boxes
        and a book-style font, and buttons, colours and the account pages have been tidied up across the site.
      </p>
      <p>
        Content lists have a new filter panel: combine several filters (for example class, species and source), keep
        them in the page address to share or bookmark, and see at a glance which entries are public, yours or shared.
        Lists page through results at the top and bottom, and the "Sample characters" setting is remembered.
      </p>
      <p>
        The character editor has a Quick start strip for generating a character, faster pickers for skills, talents,
        trappings and other content, and trappings grouped as Equipped, Carried and Stored/Assets with buttons to move
        them between groups. The sheet now shows the maximum Encumbrance and warns when it is exceeded.
      </p>
      <p>
        The character view has been redesigned to follow the layout of the paper character sheet, with empty sections
        left out. Printing is improved: characters print at full desktop layout scaled to the page, and sections are
        kept together instead of being split between pages. Maximum Encumbrance is also included in the spreadsheet
        download.
      </p>
    </UpdateEntry>
    <UpdateEntry date="9 Oct 2026">
      <p>
        Added Warhammer Fantasy Roleplay 5th Edition. The 4e | 5e switch in the navigation bar chooses which edition you
        browse; all content from the 5th Edition Core Rulebook is available.
      </p>
      <p>
        You can create 5th Edition characters by hand or generate them (level 1-4), view and print them, and download
        them as a spreadsheet or JSON file. A 5th Edition character can allow 4th Edition content that has no 5th
        Edition version yet; 4th Edition trappings count as usual, but modifiers of 4th Edition talents, traits, and
        mutations are not applied.
      </p>
      <p>Your 4th Edition characters and custom content stay exactly as they were.</p>
    </UpdateEntry>
    <!-- A rule across the cards with the toggle in the middle. -->
    <div class="flex items-center gap-3 mb-5 md:pl-[9rem]">
      <div class="flex-1 border-t border-neutral-300" />
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2 py-1 rounded text-sm font-semibold text-neutral-600 cursor-pointer transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900"
        :aria-expanded="showAll"
        @click="showAll = !showAll"
      >
        {{ showAll ? "Hide older updates" : "Show older updates" }}
        <Icon :icon="showAll ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="size-4" />
      </button>
      <div class="flex-1 border-t border-neutral-300" />
    </div>
    <template v-if="showAll">
      <UpdateEntry date="30 Sep 2026">
        <p>
          Trapping prices are now displayed and edited in Gold Crowns (GC), Silver Shillings (/-), and Brass Pennies
          (d), and the Trappings list now displays item prices in this format.
        </p>
      </UpdateEntry>
      <UpdateEntry date="27 Sep 2026">
        <p>
          When viewing details of a skill or talent, you can now see all careers (and specific levels) that have access
          to that skill or talent, including through parent groups.
        </p>
      </UpdateEntry>
      <UpdateEntry date="8 Sep 2026">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-temple-of-spite">
            The Temple of Spite
          </TextLink>
          and
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-sylvania-setting-guide">
            Sylvania: The Cursed County
          </TextLink>
        </p>
        <p>Added new Lore of Dark Magic spells, traits, talents, weapons, and trappings.</p>
      </UpdateEntry>
    </template>
  </section>
  <template v-if="showAll">
    <section>
      <h2 class="mt-6 mb-2 text-2xl font-semibold">2025</h2>
      <UpdateEntry date="3 May 2025">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-lords-of-stone-and-steel">
            Lords of Stone and Steel
          </TextLink>
        </p>
        <p>Added a few new Creature Traits.</p>
      </UpdateEntry>
      <UpdateEntry date="17 Apr 2025">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-high-elf-player-s-guide">
            High Elf Player's Guide
          </TextLink>
        </p>
        <p>Added new careers, spells and trappings.</p>
        <p>
          We added option for Career to have some of up to 5 levels. This was necessary to accommodate Mage career (5
          levels) and Smith-priest Of Vaul, Loremaster Of Hoeth, and Storm Weaver which have only 3 levels (3rd, 4th,
          5th).
        </p>
      </UpdateEntry>
    </section>
    <section>
      <h2 class="mt-6 mb-2 text-2xl font-semibold">2024</h2>
      <UpdateEntry date="30 Dec 2024">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-deft-steps-light-fingers">
            Deft Steps Light Fingers
          </TextLink>
        </p>
        <p>Added new careers and trappings.</p>
      </UpdateEntry>
      <UpdateEntry date="22 Nov 2024">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-dwarf-player-s-guide">
            Dwarf Player's Guide
          </TextLink>
        </p>
        <p>
          In this update we removed all Dwarf runes from <span class="font-semibold">Qualities and runes</span> tab and
          renamed it to <span class="font-semibold">Qualities and flaws</span>. Now, Dwarf runes have their own tab
          <span class="font-semibold">Runes</span>. New runes can be attached to items in a similarly to qualities and
          flaws. The main difference that the the same rune can be attached to an items multiple times.
        </p>
      </UpdateEntry>
      <UpdateEntry date="22 Oct 2024">
        <p>Added Creature ~150 traits. Creature traits can be attached to any character.</p>
      </UpdateEntry>
      <UpdateEntry date="9 Jun 2024">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-tribes-and-tribulations">
            Tribes and Tribulations
          </TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="6 Jun 2024">
        <p>
          Added spell types and labels and the ability to filter by them. For example, a spell can have type of "Lore
          spell" and labels "Ritual", "Lore of Light", and "Lore of Heavens". When filtering, this spell will show up if
          you filter for "Ritual" or "Lore of Light" or "Lore of Heavens".
        </p>
        <p>
          Some of the buttons, like "View/Edit" or "Create New" are now proper links. This means it is possible to right
          click on them and "open in new tab".
        </p>
      </UpdateEntry>
      <UpdateEntry date="25 May 2024">
        <p>Added hardy effect to talents and mutations.</p>
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-reikland-miscellanea">
            Reikland Miscellanea
          </TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="21 Apr 2024">
        <p>Redesigned page layout and changed colour scheme. No changes to functionality.</p>
      </UpdateEntry>
    </section>
    <section>
      <h2 class="mt-6 mb-2 text-2xl font-semibold">2023</h2>
      <UpdateEntry date="19 Nov 2023">
        <p>Added contents of:</p>
        <ul class="list-disc ml-6 mt-1">
          <li>
            <TextLink href="https://cubicle7games.com/warhammer-fantasy-starter-set"> Starter Set </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/ubersreik-adventures"> Ubersreik Adventures </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/ubersreik-adventures-ii"> Ubersreik Adventures 2 </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/wfrp-altdorf-crown-of-the-empire">
              Altdorf - Crown of the Empire
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/wfrp-the-imperial-zoo">The Imperial Zoo</TextLink>
          </li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="5 Oct 2023">
        <p>Added filter by group to Trappings.</p>
        <p>Added new Item property type (in addition to Quality and Flaw): Dwarf Rune.</p>
        <p>Added all skills, talents, items, spells, etc. from all remaining Enemy Within Campaign books:</p>
        <ul class="list-disc ml-6 mt-1">
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-3-power-behind-the-throne">
              Power Behind the Throne
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-3-power-behind-the-throne-companion">
              Power Behind the Throne Companion
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-4-the-horned-rat">
              The Horned Rat
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-4-the-horned-rat-companion">
              The Horned Rat Companion
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-5-the-empire-in-ruins">
              Empire in Ruins
            </TextLink>
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-5-the-empire-in-ruins-companion">
              Empire in Ruins Companion
            </TextLink>
          </li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="14 Sep 2023">
        <p>
          Spells and Prayers are now split into separate properties. Character has now list of spells and list of
          prayers.
        </p>
      </UpdateEntry>
      <UpdateEntry date="3 Sep 2023">
        <p>
          Added talents, spells, Warrior of Tzeentch career, herbs and other items from
          <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-2-death-on-the-reik">
            Death on the Reik
          </TextLink>
          and
          <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-2-death-on-the-reik-companion">
            Death on the Reik Companion
          </TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="28 Aug 2023">
        <p>
          Added mutations, talents, spells, and Cult Magus of Tzeentch career from
          <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-1-enemy-in-shadows">
            Enemy in Shadows
          </TextLink>
          and
          <TextLink href="https://cubicle7games.com/enemy-within-campaign-volume-1-enemy-in-shadows-companion">
            Enemy in Shadows Companion
          </TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="21 Aug 2023">
        <p>
          Added careers and weapons from
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-lustria">Lustria</TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="14 May 2023">
        <p>
          Added generation rules for halfling clans from
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-archives-of-the-empire">
            Archives of the Empire: Volume I
          </TextLink>
        </p>
      </UpdateEntry>
      <UpdateEntry date="2 May 2023">
        <p>Added generation rules (Talents, Skills, and names) from the following books:</p>
        <ul class="list-disc ml-6 mt-1">
          <li>
            <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-archives-of-the-empire-3">
              Archives of the Empire: Volume III
            </TextLink>
            Human (Altdorf South Bank), Human (Altdorf Eastend), Human (Altdorf Hexxerbezrik), Human (Altdorf
            Docklands), Dwarf (Atldorf)
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/wfrp-middenheim-city-of-the-white-wolf">
              Middenheim City of the White Wolf,
            </TextLink>
            Human (Middenheim), Human (Middenland), Human (Nordland)
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/wfrp-salzenmund-city-of-salt-and-silver">
              Salzenmund, City of Salt and Silver,
            </TextLink>
            Human (Salzenmund), Dwarf (Cragforge Clan), Dwarf (Grumsson Clan)
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-sea-of-claws">
              Sea of Claws.
            </TextLink>
            Human (Nors Bjornling), Human (Norse Sarl), Human (Norse Skaeling), Dwarf (Norse)
          </li>
          <li>
            <TextLink href="https://cubicle7games.com/wfrp-up-in-arms">Up in Arms</TextLink>
            Human (Tilea)
          </li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="24 Apr 2023">
        <p>
          Added careers from
          <TextLink href="https://cubicle7games.com/wfrp-middenheim-city-of-the-white-wolf">
            Middenheim City of the White Wolf,
          </TextLink>

          <TextLink href="https://cubicle7games.com/wfrp-salzenmund-city-of-salt-and-silver">
            Salzenmund, City of Salt and Silver,
          </TextLink>
          and
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-sea-of-claws"> Sea of Claws. </TextLink>
        </p>
        <p>
          Because of extra complexity from adding multiple careers and random career tables, we have temporarily
          disabled generation of characters with random species/career. You can still auto-generate level 1 characters
          but you have to select species and career.
        </p>
      </UpdateEntry>
      <UpdateEntry date="16 Apr 2023">
        <p>
          We are pleased to announce addition of source property to following elements: Talents, Skills, Items,
          Qualities and Flaws, Prayers and Spells, Mutations, and Careers. It indicates which source book (for example
          "Winds of Magic") contains that particular element. Each element can have multiple sources.
        </p>
        <p>
          List of Skills, Talents, etc., can now be filtered by source and other properties (depending on the element).
          This allows to use the lists as indexes for browsing multiple source books. For example, one can look up Ogre
          Careers from Archives of the Empire Vol. II, or all Melee weapons mentioned in Up in Arms.
        </p>
      </UpdateEntry>
      <UpdateEntry date="5 Mar 2023">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-archives-of-the-empire-3">
            Archives of the Empire: Volume III
          </TextLink>
        </p>
        <ul class="list-disc ml-6 mt-1">
          <li>New careers: 3 specialisations of Priest: Handrich, Solkan, and Rhya.</li>
          <li>New magic: Miracles of Handrich, Solkan, and Rhya. Spells from the Lore of Hedgecraft.</li>
          <li>New talents: Animal Assistant.</li>
          <li>New and updated Armour and Armour Qualities and Flaws.</li>
          <li>Rules for creation of Altdorf characters are <b>not</b> implemented, but will be added later on.</li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="22 Feb 2023">
        <p>
          Added contents of
          <TextLink href="https://cubicle7games.com/wfrp-archives-of-the-empire-ii">
            Archives of the Empire: Volume II
          </TextLink>
        </p>
        <ul class="list-disc ml-6 mt-1">
          <li>New careers: 3 new Ogre specific Careers: Maneater, Ogre Butcher, and Rhinox Herder.</li>
          <li>New magic: 7 new spells and a new Lore of Magic: The Lore of The Great Maw.</li>
          <li>New talents: Large and Vice.</li>
          <li>New Ogre specific weapons and armour.</li>
          <li>Siege weapons and Astrology mechanics are currently <b>not supported</b>. We will add them later on.</li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="12 Feb 2023">
        <p>
          Added contents from
          <TextLink href="https://cubicle7games.com/the-winds-of-magic-wahammer-fantasy-roleplay">
            Winds of Magic
          </TextLink>
        </p>
        <ul class="list-disc ml-6 mt-1">
          <li>New careers: 9 new Wizard specialisations, Mundane Alchemist, Scryer, and Beadle.</li>
          <li>New spells from 8 colours of magic, new Arcane spells, and new Ritual Magic spells.</li>
          <li>New skills: Augury, Psychometry, and Trade - Alchemy.</li>
          <li>New talents: Suffuse With - Wind, Magical Assistant.</li>
          <li>
            New items excluding Magic Potions and Cursed Items. Potions will be added later on as a new item type.
          </li>
        </ul>
      </UpdateEntry>
      <UpdateEntry date="10 Jan 2023">
        <p>
          Added contents from
          <TextLink href="https://cubicle7games.com/wfrp-up-in-arms">Up in Arms</TextLink>
          . This includes all new Items, Qualities/Flaws, Careers, new and updated Skills and Talents, and Miracles of
          Myrmidia. Things from Up in Arms that are currently not implemented in Hammergen: generation of Tilean
          characters and Siege Weapons (Catapults, Ballistas).
        </p>
      </UpdateEntry>
    </section>
    <section>
      <h2 class="mt-6 mb-2 text-2xl font-semibold">2022</h2>
      <UpdateEntry date="17 Dec 2022">
        <p>
          New item type: Grimoire. You can add spells to Grimoire. When viewing character, Hammergen lists all spells in
          carried and owned Grimoires.
        </p>
      </UpdateEntry>
      <UpdateEntry date="5 Dec 2022">
        <p>
          Talents and Mutations that permanently alter <b>Attributes</b>, <b>Size</b>, or <b>Movement</b> are now
          automatically taken into account when creating and viewing character. For example if you add Talent Coolheaded
          (+5WP), it will be added to attributes and skills. As usual, you can also create your custom Talents and
          Mutations that automatically modify those characteristics. Attribute values added by Talents and Mutations are
          displayed in the "Other" row of attributes.
        </p>
        <p>
          Hammergen will automatically apply modifiers only for Talents/Mutations that modify characteristics
          permanently and in all circumstances. So for example if a Mutation gives "+10 on Perception Tests involving
          sight" it will not be applied automatically. To make sure if particular Talent/Mutation has modifiers that are
          applied automatically check description of that Talent/Mutation.
        </p>
        <p>
          If you previously manually added effect of any of the Talents that give +5 to selected attribute (for example
          Coolheaded) or Mutation that changes attributes, you might want to revert that as it is now added
          automatically.
        </p>
      </UpdateEntry>
      <UpdateEntry date="15 Nov 2022">
        <p>
          Hammergen now includes Gnomes from
          <TextLink href="https://cubicle7games.com/rough-nights-hard-days"> Rough Nights & Hard Days </TextLink>
          and new careers and items from
          <TextLink href="https://cubicle7games.com/warhammer-fantasy-roleplay-archives-of-the-empire">
            Archives of the Empire: Volume I
          </TextLink>
          . We will be adding more resources soon.
        </p>
      </UpdateEntry>
    </section>
  </template>
</template>
