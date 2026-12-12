package services

import (
	"context"
	"encoding/hex"
	"fmt"
	"sync"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/jmilosze/wfrp-hammergen-go/internal/domain"
	"github.com/jmilosze/wfrp-hammergen-go/internal/domain/auth"
	wh "github.com/jmilosze/wfrp-hammergen-go/internal/domain/warhammer"
	"github.com/rs/xid"
)

type WhService struct {
	Validator   *validator.Validate
	WhDbService wh.WhDbService
}

func NewWhService(v *validator.Validate, db wh.WhDbService) *WhService {
	return &WhService{Validator: v, WhDbService: db}
}

func (s *WhService) Create(ctx context.Context, t wh.WhType, w *wh.Wh, c *auth.Claims) (*wh.Wh, error) {
	if c.Id == "anonymous" {
		return nil, fmt.Errorf("unauthorized to create wh: %w", domain.ErrUnauthorized)
	}

	w.Init()

	if err := s.Validator.Struct(w); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if err := extraCharacterValidation(t, w, s.Validator); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if err := validateEditions(w); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if !c.Admin && w.Visibility == wh.VisibilityPublic {
		return nil, fmt.Errorf("non-admin cannot create public items: %w", domain.ErrUnauthorized)
	}

	w.OwnerId = c.Id
	w.Id = hex.EncodeToString(xid.New().Bytes())
	w.ModifiedOn = time.Now().UTC()

	createdWh, err := s.WhDbService.Create(ctx, t, w)
	if err != nil {
		return nil, fmt.Errorf("failed to create wh: %w", err)
	}

	return createdWh, nil
}

func extraCharacterValidation(t wh.WhType, w *wh.Wh, validator *validator.Validate) error {
	if t == wh.WhTypeCharacter {
		char := w.Object.(*wh.Character)
		if char.Career != nil {
			err := validator.Var(char.Career.Number, "gte=1,lte=4")
			if err != nil {
				return err
			}
		}
		for _, v := range char.CareerPath {
			err := validator.Var(v.Number, "gte=1,lte=4")
			if err != nil {
				return err
			}
		}
		if err := char.ValidateEdition(char.Edition); err != nil {
			return err
		}
	}
	return nil
}

// validateEditions applies edition-specific rules to each content variant.
func validateEditions(w *wh.Wh) error {
	for e, obj := range w.Editions {
		if v, ok := obj.(wh.EditionValidator); ok {
			if err := v.ValidateEdition(e); err != nil {
				return fmt.Errorf("%s variant: %w", e, err)
			}
		}
	}
	return nil
}

func canModify(ownerId string, userId string) bool {
	return ownerId == userId
}

func (s *WhService) Update(ctx context.Context, t wh.WhType, w *wh.Wh, c *auth.Claims) (*wh.Wh, error) {
	if c.Id == "anonymous" {
		return nil, fmt.Errorf("unauthorized to update wh %s: %w", w.Id, domain.ErrUnauthorized)
	}

	w.Init()

	if err := s.Validator.Struct(w); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if err := extraCharacterValidation(t, w, s.Validator); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if err := validateEditions(w); err != nil {
		return nil, fmt.Errorf("%w: %s", domain.ErrInvalidArguments, err)
	}

	if !c.Admin && w.Visibility == wh.VisibilityPublic {
		return nil, fmt.Errorf("non-admin cannot set visibility to public: %w", domain.ErrUnauthorized)
	}

	existingWhs, err := s.WhDbService.Retrieve(ctx, t, []string{c.Id}, c.SharedAccounts, wh.WhFilter{WhIds: []string{w.Id}})
	if err != nil || len(existingWhs) == 0 {
		return nil, fmt.Errorf("wh %s not found: %w", w.Id, domain.ErrNotFound)
	}
	existingWh := existingWhs[0]

	if !canModify(existingWh.OwnerId, c.Id) {
		return nil, fmt.Errorf("unauthorized to update wh %s: %w", w.Id, domain.ErrNotFound)
	}

	if t == wh.WhTypeCharacter {
		existingChar, okExisting := existingWh.Object.(*wh.Character)
		updatedChar, okUpdated := w.Object.(*wh.Character)
		if !okExisting || !okUpdated {
			return nil, fmt.Errorf("failed to cast object to character")
		}
		if existingChar.Edition != updatedChar.Edition {
			return nil, fmt.Errorf("%w: edition of wh %s cannot be changed", domain.ErrInvalidArguments, w.Id)
		}
		if existingChar.Allow4e && !updatedChar.Allow4e {
			return nil, fmt.Errorf("%w: allow4e of wh %s cannot be turned off", domain.ErrInvalidArguments, w.Id)
		}
	}

	w.OwnerId = existingWh.OwnerId
	w.ModifiedOn = time.Now().UTC()
	updatedWh, err := s.WhDbService.Update(ctx, t, w, c.Id)
	if err != nil {
		return nil, fmt.Errorf("failed to update wh: %w", err)
	}

	return updatedWh, nil
}

func (s *WhService) Delete(ctx context.Context, t wh.WhType, e wh.Edition, whId string, c *auth.Claims) error {
	if c.Id == "anonymous" {
		return fmt.Errorf("unauthorized to delete wh %s: %w", whId, domain.ErrUnauthorized)
	}

	existingWhs, err := s.WhDbService.Retrieve(ctx, t, []string{c.Id}, c.SharedAccounts, wh.WhFilter{Edition: e, WhIds: []string{whId}})
	if err != nil || len(existingWhs) == 0 {
		return fmt.Errorf("wh %s not found: %w", whId, domain.ErrNotFound)
	}
	existingWh := existingWhs[0]

	if !canModify(existingWh.OwnerId, c.Id) {
		return nil
	}

	err = s.WhDbService.Delete(ctx, t, e, whId, c.Id)
	if err != nil {
		return fmt.Errorf("failed to delete wh: %w", err)
	}

	return nil
}

func (s *WhService) Get(ctx context.Context, t wh.WhType, c *auth.Claims, full bool, errIfNotFound bool, filter wh.WhFilter) ([]*wh.Wh, error) {
	// Full characters are resolved in each character's own edition, so they do not need one.
	fullContent := full && t != wh.WhTypeCharacter
	careerFilter := len(filter.SkillIds) > 0 || len(filter.TalentIds) > 0
	if filter.Edition == "" && (fullContent || careerFilter) {
		return nil, fmt.Errorf("%w: edition is required with full content or career filters", domain.ErrInvalidArguments)
	}

	users := []string{c.Id}

	whs, err := s.WhDbService.Retrieve(ctx, t, users, c.SharedAccounts, filter)
	if err != nil {
		return nil, fmt.Errorf("failed to retreive wh: %w", err)
	}

	for _, v := range whs {
		v.Init()
	}

	whsRet := whs

	if full {
		var whErr error
		if t == wh.WhTypeItem {
			whsRet, whErr = retrieveFullItems(ctx, s, filter.Edition, c, whsRet)
		} else if t == wh.WhTypeCharacter {
			whsRet, whErr = retrieveFullCharacters(ctx, s, c, whsRet)
		}
		if whErr != nil {
			return nil, whErr
		}
	}

	if errIfNotFound && len(filter.WhIds) != 0 && len(whsRet) != len(filter.WhIds) {
		return nil, fmt.Errorf("not all ids found: %w", domain.ErrNotFound)
	}

	return whsRet, nil
}

func retrieveFullItems(ctx context.Context, whService *WhService, e wh.Edition, claims *auth.Claims, items []*wh.Wh) ([]*wh.Wh, error) {
	allPropertyIds := make([]string, 0)
	allRuneIds := make([]string, 0)
	allSpellIds := make([]string, 0)
	for _, v := range items {
		item, ok := v.Editions[e].(*wh.Item)
		if !ok {
			return nil, fmt.Errorf("failed to cast object to item")
		}
		allPropertyIds = deduplicate(allPropertyIds, idValuesToIds(item.Properties))
		allRuneIds = deduplicate(allRuneIds, idNumbersToIds(item.Runes))
		allSpellIds = deduplicate(allSpellIds, item.Grimoire.Spells)
	}

	var wg sync.WaitGroup
	wg.Add(3)

	var allProperties []*wh.Wh
	var propertyWhErr error
	go func() {
		defer wg.Done()
		allProperties, propertyWhErr = whService.Get(ctx, wh.WhTypeProperty, claims, false, false, wh.WhFilter{Edition: e, WhIds: allPropertyIds})
	}()

	var allSpells []*wh.Wh
	var spellWhErr error
	go func() {
		defer wg.Done()
		allSpells, spellWhErr = whService.Get(ctx, wh.WhTypeSpell, claims, false, false, wh.WhFilter{Edition: e, WhIds: allSpellIds})
	}()

	var allRunes []*wh.Wh
	var runesWhErr error
	go func() {
		defer wg.Done()
		allRunes, runesWhErr = whService.Get(ctx, wh.WhTypeRune, claims, false, false, wh.WhFilter{Edition: e, WhIds: allRuneIds})
	}()

	wg.Wait()

	if propertyWhErr != nil {
		return nil, fmt.Errorf("failed to get wh-properties: %w", propertyWhErr)
	}

	if spellWhErr != nil {
		return nil, fmt.Errorf("failed to get wh-spells: %w", spellWhErr)
	}

	if runesWhErr != nil {
		return nil, fmt.Errorf("failed to get wh-runes: %w", runesWhErr)
	}

	fullItems := make([]*wh.Wh, 0)
	for _, v := range items {
		item, ok := v.Editions[e].(*wh.Item)
		if !ok {
			return nil, fmt.Errorf("failed to cast object to item")
		}
		fullItemObject, err := item.ToFull(allProperties, allSpells, allRunes)
		if err != nil {
			return nil, fmt.Errorf("failed convert wh-item to full item")
		}
		fullItem := v.CopyHeaders()
		fullItem.Editions = map[wh.Edition]wh.WhObject{e: fullItemObject}
		fullItems = append(fullItems, fullItem)
	}

	return fullItems, nil
}

func deduplicate[T comparable](slices ...[]T) []T {
	seen := make(map[T]struct{})
	var result []T
	for _, s := range slices {
		for _, v := range s {
			if _, ok := seen[v]; !ok {
				seen[v] = struct{}{}
				result = append(result, v)
			}
		}
	}
	return result
}

func idNumbersToIds(items []wh.IdNumber) []string {
	ids := make([]string, len(items))
	for i, item := range items {
		ids[i] = item.Id
	}
	return ids
}

func idNumberValuesToIds(items []wh.IdNumberValue) []string {
	ids := make([]string, len(items))
	for i, item := range items {
		ids[i] = item.Id
	}
	return ids
}

func idValuesToIds(items []wh.IdValue) []string {
	ids := make([]string, len(items))
	for i, item := range items {
		ids[i] = item.Id
	}
	return ids
}

// retrieveFullCharacters resolves the references of each character in the character's own edition.
func retrieveFullCharacters(ctx context.Context, whService *WhService, claims *auth.Claims, characters []*wh.Wh) ([]*wh.Wh, error) {
	byEdition := make(map[wh.Edition][]*wh.Wh)
	for _, v := range characters {
		character, ok := v.Object.(*wh.Character)
		if !ok {
			return nil, fmt.Errorf("failed to cast object to character")
		}
		byEdition[character.Edition] = append(byEdition[character.Edition], v)
	}

	fullById := make(map[string]*wh.Wh, len(characters))
	for e, editionCharacters := range byEdition {
		fullCharacters, err := retrieveFullCharactersOfEdition(ctx, whService, e, claims, editionCharacters)
		if err != nil {
			return nil, err
		}
		for _, v := range fullCharacters {
			fullById[v.Id] = v
		}
	}

	fullCharacters := make([]*wh.Wh, 0, len(characters))
	for _, v := range characters {
		fullCharacters = append(fullCharacters, fullById[v.Id])
	}
	return fullCharacters, nil
}

func retrieveFullCharactersOfEdition(ctx context.Context, whService *WhService, e wh.Edition, claims *auth.Claims, characters []*wh.Wh) ([]*wh.Wh, error) {
	allItemIds := make([]string, 0)
	allTalentIds := make([]string, 0)
	allCareerIds := make([]string, 0)
	allMutationIds := make([]string, 0)
	allSpellIds := make([]string, 0)
	allPrayerIds := make([]string, 0)
	allTraitIds := make([]string, 0)
	allSkillIds := make([]string, 0)
	allow4e := false
	hasStarSign := false
	for _, v := range characters {
		character, ok := v.Object.(*wh.Character)
		if !ok {
			return nil, fmt.Errorf("failed to cast object to character")
		}
		allow4e = allow4e || (character.Edition == wh.Edition5e && character.Allow4e)
		hasStarSign = hasStarSign || character.StarSign != ""
		allSkillIds = deduplicate(allSkillIds, idNumbersToIds(character.Skills))
		allItemIds = deduplicate(allItemIds, idNumberValuesToIds(character.EquippedItems), idNumberValuesToIds(character.CarriedItems), idNumberValuesToIds(character.StoredItems))
		allTalentIds = deduplicate(allTalentIds, idNumbersToIds(character.Talents))
		allCareerIds = deduplicate(allCareerIds, idNumbersToIds(character.CareerPath))
		if character.Career != nil {
			allCareerIds = deduplicate(allCareerIds, []string{character.Career.Id})
		}

		allMutationIds = deduplicate(allMutationIds, character.Mutations)
		allSpellIds = deduplicate(allSpellIds, character.Spells)
		allPrayerIds = deduplicate(allPrayerIds, character.Prayers)
		allTraitIds = deduplicate(allTraitIds, idValuesToIds(character.Traits))
	}

	var wg sync.WaitGroup
	wg.Add(8)

	components := map[wh.WhType]*struct {
		err  error
		full bool
		wh   []*wh.Wh
		ids  []string
	}{
		wh.WhTypeItem:     {err: nil, full: true, wh: nil, ids: allItemIds},
		wh.WhTypeSkill:    {err: nil, full: false, wh: nil, ids: []string{}},
		wh.WhTypeTalent:   {err: nil, full: false, wh: nil, ids: allTalentIds},
		wh.WhTypeCareer:   {err: nil, full: false, wh: nil, ids: allCareerIds},
		wh.WhTypeMutation: {err: nil, full: false, wh: nil, ids: allMutationIds},
		wh.WhTypeSpell:    {err: nil, full: false, wh: nil, ids: allSpellIds},
		wh.WhTypePrayer:   {err: nil, full: false, wh: nil, ids: allPrayerIds},
		wh.WhTypeTrait:    {err: nil, full: false, wh: nil, ids: allTraitIds},
	}

	for k := range components {
		k := k
		v := components[k]
		go func() {
			defer wg.Done()
			v.wh, v.err = whService.Get(ctx, k, claims, v.full, false, wh.WhFilter{Edition: e, WhIds: v.ids})
		}()
	}

	wg.Wait()

	for _, v := range components {
		if v.err != nil {
			return nil, fmt.Errorf("failed to get wh: %w", v.err)
		}
	}

	// 5e characters with allow4e may reference 4e content that has no 5e version: load the references that were
	// not found in 5e with their 4e variant.
	if allow4e && e == wh.Edition5e {
		components[wh.WhTypeSkill].ids = allSkillIds
		for k, v := range components {
			missing := missingIds(v.ids, v.wh)
			if len(missing) == 0 {
				continue
			}
			found4e, err := whService.Get(ctx, k, claims, v.full, false, wh.WhFilter{Edition: wh.Edition4e, WhIds: missing})
			if err != nil {
				return nil, fmt.Errorf("failed to get 4e wh: %w", err)
			}
			v.wh = append(v.wh, found4e...)
		}
	}

	var starSigns []*wh.GenStarSign
	if hasStarSign {
		var err error
		starSigns, err = whService.WhDbService.RetrieveStarSigns(ctx)
		if err != nil {
			return nil, fmt.Errorf("failed to get star signs: %w", err)
		}
	}

	fullCharacters := make([]*wh.Wh, 0)
	for _, v := range characters {
		character, ok := v.Object.(*wh.Character)
		if !ok {
			return nil, fmt.Errorf("failed to cast object to character")
		}
		fullCharacter := v.CopyHeaders()
		var err error
		fullCharacter.Object, err = character.ToFull(components[wh.WhTypeItem].wh, components[wh.WhTypeSkill].wh, components[wh.WhTypeTalent].wh, components[wh.WhTypeMutation].wh, components[wh.WhTypeSpell].wh, components[wh.WhTypePrayer].wh, components[wh.WhTypeTrait].wh, components[wh.WhTypeCareer].wh, starSigns)
		if err != nil {
			return nil, fmt.Errorf("failed convert wh-character to full character: %w", err)
		}

		fullCharacters = append(fullCharacters, fullCharacter)
	}

	return fullCharacters, nil
}

// missingIds returns the ids that are not in whs.
func missingIds(ids []string, whs []*wh.Wh) []string {
	found := make(map[string]bool, len(whs))
	for _, w := range whs {
		found[w.Id] = true
	}
	missing := make([]string, 0)
	for _, id := range ids {
		if !found[id] {
			missing = append(missing, id)
		}
	}
	return missing
}

func (s *WhService) GetGenerationProps(ctx context.Context, e wh.Edition) (*wh.GenProps, error) {
	generationPropsMap, err := s.WhDbService.RetrieveGenerationProps(ctx, e)
	if err != nil {
		return nil, fmt.Errorf("failed to get generationProps: %w", err)
	}

	if e == wh.Edition5e {
		generationPropsMap.StarSigns, err = s.WhDbService.RetrieveStarSigns(ctx)
		if err != nil {
			return nil, fmt.Errorf("failed to get star signs: %w", err)
		}
	}

	return generationPropsMap, nil
}
