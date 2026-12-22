import { computed, MaybeRefOrGetter, Ref, ref, toValue, watch, watchEffect } from "vue";
import { useAuth } from "./auth.ts";
import { LoadState, useWhList } from "./whList.ts";
import { ApiHeaders, ContentApi, WhApi } from "@/services/wh/core/api.ts";
import { Edition } from "@/services/wh/core/edition.ts";
import { Visibility, WhProperty, isNew } from "@/services/wh/core/entity.ts";
import { SubmissionState } from "@/utils/submission.ts";
import { authRequest } from "@/services/auth.ts";
import { Character } from "@/services/wh/character/character.ts";
import { Career, careerApi } from "@/services/wh/content/career.ts";
import { itemApi } from "@/services/wh/content/item.ts";
import { mutationApi } from "@/services/wh/content/mutation.ts";
import { prayerApi } from "@/services/wh/content/prayer.ts";
import { skillApi } from "@/services/wh/content/skill.ts";
import { spellApi } from "@/services/wh/content/spell.ts";
import { talentApi } from "@/services/wh/content/talent.ts";
import { traitApi } from "@/services/wh/content/trait.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { creationCareerName } from "@/services/wh/character/generation/shared/career.ts";
import { GuidedState5e } from "@/services/wh/character/generation/5e/guided5e.ts";
import { StarSign } from "@/services/wh/character/starSign.ts";

// useCharacterEdit edits a single-edition entity (a character of the given edition): the loaded one, or a new one
// started from whInstance when nothing is loaded.
export function useCharacterEdit<T extends WhProperty, TResponse extends ApiHeaders>(
  whInstance: T,
  loaded: T | undefined,
  elementApi: WhApi<T, TResponse>,
  edition: Edition,
) {
  const auth = useAuth();

  if (auth.isAdmin.value && isNew(whInstance.id)) {
    whInstance.visibility = Visibility.Public;
  }

  const wh = ref((loaded ?? whInstance).copy());
  const whOriginal = ref(wh.value.copy());

  const submissionState = ref(new SubmissionState());
  const showSubmissionStatus = ref(false);

  const hasChanged = computed(() => !wh.value.isEqualTo(whOriginal.value));

  const canEdit = computed(() => isNew(wh.value.id) || auth.canEdit(wh.value.ownerId));

  async function submitForm(): Promise<boolean> {
    submissionState.value.setInProgress();

    if (!wh.value.isValid(edition)) {
      submissionState.value.setValidationError();
      return false;
    }

    showSubmissionStatus.value = true;

    try {
      if (isNew(wh.value.id)) {
        await elementApi.createElement(wh.value);
        submissionState.value.setSuccess(`${wh.value.name} created successfully.`);
        return true;
      } else {
        await elementApi.updateElement(wh.value);
        submissionState.value.setSuccess(`${wh.value.name} updated successfully.`);
        return true;
      }
    } catch (error) {
      submissionState.value.setFailureFromError(error);
      return false;
    }
  }

  async function deleteItem(): Promise<boolean> {
    if (isNew(wh.value.id)) {
      return false;
    }

    submissionState.value.setInProgress();
    try {
      await elementApi.deleteElement(wh.value.id, edition);
      whOriginal.value = wh.value.copy() as T;
      return true;
    } catch (error) {
      submissionState.value.setFailureFromError(error);
      showSubmissionStatus.value = true;
      return false;
    }
  }

  function resetForm() {
    wh.value = whInstance.copy() as T;
    whOriginal.value = whInstance.copy() as T;
  }

  return {
    wh,
    canEdit,
    whOriginal,
    submitForm,
    deleteItem,
    hasChanged,
    submissionState,
    resetForm,
    showSubmissionStatus,
  };
}

// useCharacterContentList loads a content type in the character's edition (own) and, while allow4e or load4e is on
// (5e characters only), also its 4e list. notIn5e is the 4e content that has no 5e version, for the generator and
// guided creation when they offer 4e careers (load4e); fourEOnly is the same while the character allows 4e content.
// withAllowed is own plus fourEOnly; fourEIds are the ids of fourEOnly. own alone is used where 4e content must not
// count (talent, trait and mutation modifiers, group skills and talents in creation).
function useCharacterContentList<T extends WhProperty>(
  elementApi: ContentApi<T>,
  edition: Edition,
  allow4e: MaybeRefOrGetter<boolean>,
  load4e: MaybeRefOrGetter<boolean>,
) {
  const own = useWhList(elementApi, edition);
  const list4e = useWhList(elementApi, "4e");

  own.loadWhList();
  watch(
    () => toValue(allow4e) || toValue(load4e),
    (newVal) => {
      if (newVal && list4e.whList.value.length === 0) {
        list4e.loadWhList();
      }
    },
    { immediate: true },
  );

  const notIn5e = computed(() => {
    const ownIds = new Set(own.whList.value.map((x) => x.id));
    return list4e.whList.value.filter((x) => !ownIds.has(x.id));
  });
  const fourEOnly = computed(() => (toValue(allow4e) ? notIn5e.value : []));

  const withAllowed = computed(() => [...own.whList.value, ...fourEOnly.value]);
  const fourEIds = computed(() => (toValue(allow4e) ? new Set(fourEOnly.value.map((x) => x.id)) : undefined));
  const loading = computed(() => own.loading.value || list4e.loading.value);

  async function reload(): Promise<void> {
    await Promise.all([
      own.loadWhList(),
      toValue(allow4e) || toValue(load4e) ? list4e.loadWhList() : Promise.resolve(),
    ]);
  }

  return { own, list4e, notIn5e, withAllowed, fourEIds, fourEOnly, loading, reload };
}

// useCharacterContent loads the content a character editor offers, in the character's edition plus 4e content when a
// 5e character allows it, and keeps the character's talent, trait and mutation modifiers in step with the loaded
// content of its own edition. load4e: the generator or guided creation offers 4e careers (5e only), so the 4e lists
// load without the character allowing 4e content yet. loading: some list is loading. loadStates: every list, for
// showing load errors.
export function useCharacterContent(wh: Ref<Character>, edition: Edition, load4e: MaybeRefOrGetter<boolean>) {
  const allow4e = () => edition === "5e" && wh.value.allow4e;
  const creation4e = () => edition === "5e" && toValue(load4e);
  const careers = useCharacterContentList(careerApi(authRequest), edition, allow4e, creation4e);
  const skills = useCharacterContentList(skillApi(authRequest), edition, allow4e, creation4e);
  const talents = useCharacterContentList(talentApi(authRequest), edition, allow4e, creation4e);
  const items = useCharacterContentList(itemApi(authRequest), edition, allow4e, creation4e);

  const content = {
    careers,
    spells: useCharacterContentList(spellApi(authRequest), edition, allow4e, false),
    prayers: useCharacterContentList(prayerApi(authRequest), edition, allow4e, false),
    traits: useCharacterContentList(traitApi(authRequest), edition, allow4e, false),
    mutations: useCharacterContentList(mutationApi(authRequest), edition, allow4e, false),
    skills,
    talents,
    items,
  };

  watch(
    () => content.talents.own.whList.value,
    (talents) => wh.value.hydrateTalentModifiers(talents),
    {
      immediate: true,
    },
  );
  watch(
    () => content.mutations.own.whList.value,
    (mutations) => wh.value.hydrateMutationModifiers(mutations),
    {
      immediate: true,
    },
  );
  watch(
    () => content.traits.own.whList.value,
    (traits) => wh.value.hydrateTraitModifiers(traits),
    {
      immediate: true,
    },
  );

  const lists = Object.values(content);
  const loading = computed(() => lists.some((x) => x.loading.value));
  const loadStates: LoadState[] = lists.flatMap((x) => [x.own, x.list4e]);

  return { ...content, loading, loadStates };
}

export type CharacterContent = ReturnType<typeof useCharacterContent>;

// useStarSignModifiers keeps the characteristics of the character's star sign in step with its sign (also when the
// sheet gets another character) and the Star Sign Table once it is loaded.
export function useStarSignModifiers(wh: Ref<Character>, starSigns: () => StarSign[]) {
  watch([() => wh.value, () => wh.value.starSign, starSigns], () => wh.value.hydrateStarSignModifiers(starSigns()), {
    immediate: true,
  });
}

// useGenerationCareers is the generator's career choice: the careers open to the chosen species that have all four
// levels, by name (4e ones marked); the chosen one moves to the first option when it is no longer offered.
export function useGenerationCareers(
  species: Ref<SpeciesWithRegion>,
  careers: Ref<Career[]>,
  fourECareerIds: MaybeRefOrGetter<Set<string>>,
) {
  const careerOpts = computed(() =>
    careers.value
      .filter((x) => x.allowedForSpeciesWithRegion(species.value))
      .filter((x) => x.level1.exists && x.level2.exists && x.level3.exists && x.level4.exists)
      .map((x) => ({ text: creationCareerName(x, toValue(fourECareerIds)), value: x.id }))
      .sort((a, b) => a.text.localeCompare(b.text)),
  );
  const selectedCareer = ref("");

  watch(
    careerOpts,
    (newVal) => {
      if (!newVal.some((x) => x.value === selectedCareer.value)) {
        selectedCareer.value = newVal.length > 0 ? newVal[0].value : "";
      }
    },
    { immediate: true },
  );

  return { careerOpts, selectedCareer };
}

// useCreationAllow4e is Allow 4e content in the 5e generator and guided creation (HG-76). Ticked on the sheet by hand
// (confirm), it is on and locked in both, also after guided creation's Start over. Otherwise each has its own toggle
// (guided creation's is in its state, so it is kept when guided creation is closed), and the character either one
// makes sets both (created), so the next creation starts from the sheet's value.
export function useCreationAllow4e(guidedState: Ref<GuidedState5e>) {
  const locked = ref(false);
  const generator = ref(false);

  watchEffect(() => {
    if (locked.value) {
      generator.value = true;
      guidedState.value.allow4e = true;
    }
  });

  function confirm() {
    locked.value = true;
  }

  function created(allow4e: boolean) {
    generator.value = allow4e;
    guidedState.value.allow4e = allow4e;
  }

  return { locked, generator, confirm, created };
}
