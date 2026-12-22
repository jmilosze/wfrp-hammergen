package services

import (
	"context"
	"errors"
	"fmt"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/jmilosze/wfrp-hammergen-go/internal/dependencies/validator"
	"github.com/jmilosze/wfrp-hammergen-go/internal/domain"
	"github.com/jmilosze/wfrp-hammergen-go/internal/domain/auth"
	wh "github.com/jmilosze/wfrp-hammergen-go/internal/domain/warhammer"
	"github.com/jmilosze/wfrp-hammergen-go/test/mock_data"
)

func TestDeduplicate(t *testing.T) {
	tests := []struct {
		name   string
		slices [][]string
		want   []string
	}{
		{
			name:   "empty input",
			slices: [][]string{},
			want:   nil,
		},
		{
			name:   "all empty slices",
			slices: [][]string{{}, {}, {}},
			want:   nil,
		},
		{
			name:   "single slice with duplicates",
			slices: [][]string{{"a", "b", "a", "c", "b"}},
			want:   []string{"a", "b", "c"},
		},
		{
			name: "multiple slices with duplicates preserving first occurrence order",
			slices: [][]string{
				{"id-1", "id-2"},
				{"id-2", "id-3", "id-4"},
				{"id-1", "id-5"},
			},
			want: []string{"id-1", "id-2", "id-3", "id-4", "id-5"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := deduplicate(tt.slices...)
			if !reflect.DeepEqual(got, tt.want) && !(len(got) == 0 && len(tt.want) == 0) {
				t.Errorf("deduplicate() = %v, want %v", got, tt.want)
			}
		})
	}
}

func TestIdNumbersToIds(t *testing.T) {
	items := []wh.IdNumber{
		{Id: "item-1", Number: 2},
		{Id: "item-2", Number: 1},
		{Id: "item-3", Number: 5},
	}

	want := []string{"item-1", "item-2", "item-3"}
	got := idNumbersToIds(items)

	if !reflect.DeepEqual(got, want) {
		t.Errorf("idNumbersToIds() = %v, want %v", got, want)
	}
}

func TestGetRequiresEditionWithFullOrCareerFilters(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	ctx := context.Background()
	claims := &auth.Claims{Id: "user1"}

	for name, tc := range map[string]struct {
		full   bool
		filter wh.WhFilter
	}{
		"full":     {full: true, filter: wh.WhFilter{}},
		"skillId":  {filter: wh.WhFilter{SkillIds: []string{"s1"}}},
		"talentId": {filter: wh.WhFilter{TalentIds: []string{"t1"}}},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := s.Get(ctx, wh.WhTypeCareer, claims, tc.full, false, tc.filter)
			if !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected ErrInvalidArguments, got %v", err)
			}
		})
	}
}

type fakeWhDb struct {
	wh.WhDbService
	existing *wh.Wh
	updated  bool
}

func (f *fakeWhDb) Retrieve(_ context.Context, _ wh.WhType, _ []string, _ []string, _ wh.WhFilter) ([]*wh.Wh, error) {
	return []*wh.Wh{f.existing}, nil
}

func (f *fakeWhDb) Create(_ context.Context, _ wh.WhType, w *wh.Wh) (*wh.Wh, error) {
	return w, nil
}

func (f *fakeWhDb) Update(_ context.Context, _ wh.WhType, w *wh.Wh, _ string) (*wh.Wh, error) {
	f.updated = true
	return w, nil
}

// newMockCharacter returns a copy of a valid mock character with the given edition.
func newMockCharacter(e wh.Edition) *wh.Character {
	character := *mock_data.NewMockCharacter()[0].Object.(*wh.Character)
	character.Edition = e
	return &character
}

func newTestWhService(t *testing.T, db wh.WhDbService) *WhService {
	val, err := validator.NewValidator()
	if err != nil {
		t.Fatal(err)
	}
	return NewWhService(val, db, time.Hour, time.Now)
}

func TestCreateAndUpdateSetModifiedOn(t *testing.T) {
	db := &fakeWhDb{existing: &wh.Wh{Id: "id1", OwnerId: "user1", Object: newMockCharacter(wh.Edition4e)}}
	s := newTestWhService(t, db)
	claims := &auth.Claims{Id: "user1"}
	before := time.Now()

	created, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: newMockCharacter(wh.Edition4e)}, claims)
	if err != nil {
		t.Fatal(err)
	}
	if created.ModifiedOn.Before(before) {
		t.Errorf("create: modifiedOn %v not set", created.ModifiedOn)
	}

	updated, err := s.Update(context.Background(), wh.WhTypeCharacter, &wh.Wh{Id: "id1", Object: newMockCharacter(wh.Edition4e)}, claims)
	if err != nil {
		t.Fatal(err)
	}
	if updated.ModifiedOn.Before(before) {
		t.Errorf("update: modifiedOn %v not set", updated.ModifiedOn)
	}
}

func TestUpdateCharacterEditionCannotChange(t *testing.T) {
	db := &fakeWhDb{existing: &wh.Wh{Id: "id1", OwnerId: "user1", Object: newMockCharacter(wh.Edition4e)}}
	s := newTestWhService(t, db)

	character5e := newMockCharacter(wh.Edition5e)
	character5e.Species = wh.CharacterSpeciesHumanReikland
	update := &wh.Wh{Id: "id1", Object: character5e}
	_, err := s.Update(context.Background(), wh.WhTypeCharacter, update, &auth.Claims{Id: "user1"})
	if !errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "cannot be changed") {
		t.Errorf("expected edition change error, got %v", err)
	}
	if db.updated {
		t.Error("expected character not to be updated")
	}

	update = &wh.Wh{Id: "id1", Object: newMockCharacter(wh.Edition4e)}
	if _, err = s.Update(context.Background(), wh.WhTypeCharacter, update, &auth.Claims{Id: "user1"}); err != nil {
		t.Fatalf("expected update with the same edition to succeed, got %v", err)
	}
	if !db.updated {
		t.Error("expected character to be updated")
	}
}

func TestCreateCharacterRequiresValidEdition(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	for _, e := range []wh.Edition{"", "6e"} {
		t.Run(string(e), func(t *testing.T) {
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: newMockCharacter(e)}, &auth.Claims{Id: "user1"})
			if !errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "Edition") {
				t.Errorf("expected edition validation error, got %v", err)
			}
		})
	}
}

func TestCreateCharacterValidatesSpeciesPerEdition(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	for name, tc := range map[string]struct {
		edition wh.Edition
		species wh.CharacterSpecies
		wantErr bool
	}{
		"4e gnome":            {wh.Edition4e, wh.CharacterSpeciesGnomeDefault, false},
		"4e human default":    {wh.Edition4e, wh.CharacterSpeciesHumanDefault, false},
		"5e human (Reikland)": {wh.Edition5e, wh.CharacterSpeciesHumanReikland, false},
		"5e wood elf":         {wh.Edition5e, wh.CharacterSpeciesWoodElfDefault, false},
		"5e human default":    {wh.Edition5e, wh.CharacterSpeciesHumanDefault, true},
		"5e gnome":            {wh.Edition5e, wh.CharacterSpeciesGnomeDefault, true},
	} {
		t.Run(name, func(t *testing.T) {
			character := newMockCharacter(tc.edition)
			character.Species = tc.species
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character}, &auth.Claims{Id: "user1"})
			if tc.wantErr && (!errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "not available in 5e")) {
				t.Errorf("expected species error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestCreateCharacterCareerTicksLimit(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	for ticks, wantErr := range map[int]bool{0: false, 36: false, 37: true, -1: true} {
		t.Run(fmt.Sprint(ticks), func(t *testing.T) {
			character := newMockCharacter(wh.Edition5e)
			character.Species = wh.CharacterSpeciesHumanReikland
			character.CareerTicks = ticks
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character}, &auth.Claims{Id: "user1"})
			if wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected ErrInvalidArguments, got %v", err)
			}
			if !wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestCreateCharacterCareer(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	cases := map[string]struct {
		career  *wh.IdNumber
		wantErr bool
	}{
		"no career":      {nil, false},
		"valid career":   {&wh.IdNumber{Id: "aaaaaaaaaaaaaaaaaaaaaaaa", Number: 4}, false},
		"empty id":       {&wh.IdNumber{Id: "", Number: 1}, true},
		"level too high": {&wh.IdNumber{Id: "aaaaaaaaaaaaaaaaaaaaaaaa", Number: 5}, true},
	}
	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			character := newMockCharacter(wh.Edition4e)
			character.Career = tc.career
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character}, &auth.Claims{Id: "user1"})
			if tc.wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected ErrInvalidArguments, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestCharacterAllow4eOnlyIn5e(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	character4e := newMockCharacter(wh.Edition4e)
	character4e.Allow4e = true
	_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character4e}, &auth.Claims{Id: "user1"})
	if !errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "allow4e") {
		t.Errorf("4e: expected allow4e error, got %v", err)
	}

	character5e := newMockCharacter(wh.Edition5e)
	character5e.Species = wh.CharacterSpeciesHumanReikland
	character5e.Allow4e = true
	if _, err = s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character5e}, &auth.Claims{Id: "user1"}); err != nil {
		t.Errorf("5e: expected no error, got %v", err)
	}
}

func TestCharacterStarSignIn5eNeedsAllow4e(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})

	for name, tc := range map[string]struct {
		edition wh.Edition
		allow4e bool
		wantErr bool
	}{
		"4e":              {wh.Edition4e, false, false},
		"5e with allow4e": {wh.Edition5e, true, false},
		"5e":              {wh.Edition5e, false, true},
	} {
		t.Run(name, func(t *testing.T) {
			character := newMockCharacter(tc.edition)
			character.Species = wh.CharacterSpeciesHumanReikland
			character.Allow4e = tc.allow4e
			character.StarSign = "the-drummer"
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, &wh.Wh{Object: character}, &auth.Claims{Id: "user1"})
			if tc.wantErr && (!errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "starSign")) {
				t.Errorf("expected starSign error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestUpdateCharacterAllow4eCannotBeTurnedOff(t *testing.T) {
	newCharacter := func(allow4e bool) *wh.Character {
		character := newMockCharacter(wh.Edition5e)
		character.Species = wh.CharacterSpeciesHumanReikland
		character.Allow4e = allow4e
		return character
	}

	for name, tc := range map[string]struct {
		existing, updated bool
		wantErr           bool
	}{
		"turn on":  {false, true, false},
		"keep on":  {true, true, false},
		"keep off": {false, false, false},
		"turn off": {true, false, true},
	} {
		t.Run(name, func(t *testing.T) {
			db := &fakeWhDb{existing: &wh.Wh{Id: "id1", OwnerId: "user1", Object: newCharacter(tc.existing)}}
			s := newTestWhService(t, db)
			_, err := s.Update(context.Background(), wh.WhTypeCharacter, &wh.Wh{Id: "id1", Object: newCharacter(tc.updated)}, &auth.Claims{Id: "user1"})
			if tc.wantErr && (!errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "cannot be turned off")) {
				t.Errorf("expected allow4e error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

// editionWhDb returns the documents of a type that match the filter's ids and edition (characters by id only), and
// generation props with its star signs.
type editionWhDb struct {
	wh.WhDbService
	docs      map[wh.WhType][]*wh.Wh
	starSigns []*wh.GenStarSign
}

func (f *editionWhDb) RetrieveGenerationProps(_ context.Context, _ wh.Edition) (*wh.GenProps, error) {
	return &wh.GenProps{StarSigns: f.starSigns}, nil
}

func (f *editionWhDb) RetrievePublic(_ context.Context, t wh.WhType) ([]*wh.Wh, error) {
	result := make([]*wh.Wh, 0)
	for _, w := range f.docs[t] {
		if w.Visibility == wh.VisibilityPublic {
			result = append(result, w)
		}
	}
	return result, nil
}

func (f *editionWhDb) Retrieve(_ context.Context, t wh.WhType, _ []string, _ []string, filter wh.WhFilter) ([]*wh.Wh, error) {
	result := make([]*wh.Wh, 0)
	for _, w := range f.docs[t] {
		if filter.ExcludePublic && w.Visibility == wh.VisibilityPublic {
			continue
		}
		if len(filter.WhIds) > 0 && !slices.Contains(filter.WhIds, w.Id) {
			continue
		}
		if t != wh.WhTypeCharacter && filter.Edition != "" && w.Editions[filter.Edition] == nil {
			continue
		}
		result = append(result, w)
	}
	return result, nil
}

func TestFullCharacterAllow4eResolves4eOnlyContent(t *testing.T) {
	talent := func() *wh.Talent { return mock_data.NewMockTalents()[0].Object.(*wh.Talent) }
	skill := func() *wh.Skill { return mock_data.NewMockSkills()[0].Object.(*wh.Skill) }
	docs := map[wh.WhType][]*wh.Wh{
		wh.WhTypeTalent: {
			{Id: "talent5e", Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: talent(), wh.Edition5e: talent()}},
			{Id: "talent4e", Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: talent()}},
		},
		wh.WhTypeSkill: {
			{Id: "skill4e", Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: skill()}},
		},
		wh.WhTypeCareer: {
			{Id: "career5e", Editions: map[wh.Edition]wh.WhObject{wh.Edition5e: newMockCareer("")}},
		},
	}

	for _, allow4e := range []bool{true, false} {
		t.Run(fmt.Sprintf("allow4e %v", allow4e), func(t *testing.T) {
			character := newMockCharacter(wh.Edition5e)
			character.Allow4e = allow4e
			character.Talents = []wh.IdNumber{{Id: "talent5e", Number: 1}, {Id: "talent4e", Number: 1}}
			character.Skills = []wh.IdNumber{{Id: "skill4e", Number: 5}}
			character.EquippedItems, character.CarriedItems, character.StoredItems = nil, nil, nil
			character.Spells, character.Prayers, character.Traits, character.Mutations = nil, nil, nil, nil
			character.CareerPath, character.Career = nil, &wh.IdNumber{Id: "career5e", Number: 1}
			character.Init()
			docs[wh.WhTypeCharacter] = []*wh.Wh{{Id: "char1", Object: character}}

			s := newTestWhService(t, &editionWhDb{docs: docs})
			result, err := s.Get(context.Background(), wh.WhTypeCharacter, &auth.Claims{Id: "user1"}, true, false, wh.WhFilter{WhIds: []string{"char1"}})
			if err != nil {
				t.Fatalf("expected no error, got %v", err)
			}
			full := result[0].Object.(*wh.CharacterFull)
			wantTalents, wantSkills := 1, 0
			if allow4e {
				wantTalents, wantSkills = 2, 1
			}
			if len(full.Talents) != wantTalents || len(full.Skills) != wantSkills {
				t.Errorf("expected %d talents and %d skills, got %d and %d", wantTalents, wantSkills, len(full.Talents), len(full.Skills))
			}
		})
	}
}

func TestFullCharactersResolvedInOwnEdition(t *testing.T) {
	talent := func() *wh.Talent { return mock_data.NewMockTalents()[0].Object.(*wh.Talent) }
	newCharacter := func(e wh.Edition, talentId string) *wh.Character {
		character := newMockCharacter(e)
		character.Talents = []wh.IdNumber{{Id: talentId, Number: 1}}
		character.Skills, character.EquippedItems, character.CarriedItems, character.StoredItems = nil, nil, nil, nil
		character.Spells, character.Prayers, character.Traits, character.Mutations = nil, nil, nil, nil
		character.CareerPath, character.Career = nil, nil
		character.Init()
		return character
	}
	docs := map[wh.WhType][]*wh.Wh{
		wh.WhTypeTalent: {
			{Id: "talent4e", Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: talent()}},
			{Id: "talent5e", Editions: map[wh.Edition]wh.WhObject{wh.Edition5e: talent()}},
		},
		wh.WhTypeCharacter: {
			{Id: "char5e", Object: newCharacter(wh.Edition5e, "talent5e")},
			{Id: "char4e", Object: newCharacter(wh.Edition4e, "talent4e")},
			{Id: "char5eWith4eTalent", Object: newCharacter(wh.Edition5e, "talent4e")},
		},
	}

	s := newTestWhService(t, &editionWhDb{docs: docs})
	result, err := s.Get(context.Background(), wh.WhTypeCharacter, &auth.Claims{Id: "user1"}, true, false, wh.WhFilter{})
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	for i, want := range []struct {
		id      string
		edition wh.Edition
		talents int
	}{
		{id: "char5e", edition: wh.Edition5e, talents: 1},
		{id: "char4e", edition: wh.Edition4e, talents: 1},
		{id: "char5eWith4eTalent", edition: wh.Edition5e, talents: 0},
	} {
		full := result[i].Object.(*wh.CharacterFull)
		if result[i].Id != want.id || full.Edition != want.edition || len(full.Talents) != want.talents {
			t.Errorf("result %d: expected %s (%s) with %d talents, got %s (%s) with %d", i, want.id, want.edition, want.talents, result[i].Id, full.Edition, len(full.Talents))
		}
	}
}

func TestFullCharacterResolvesStarSign(t *testing.T) {
	newCharacter := func(starSign string) *wh.Character {
		character := newMockCharacter(wh.Edition4e)
		character.StarSign = starSign
		character.Skills, character.Talents, character.EquippedItems, character.CarriedItems, character.StoredItems = nil, nil, nil, nil, nil
		character.Spells, character.Prayers, character.Traits, character.Mutations = nil, nil, nil, nil
		character.CareerPath, character.Career = nil, nil
		character.Init()
		return character
	}
	db := &editionWhDb{
		docs: map[wh.WhType][]*wh.Wh{
			wh.WhTypeCharacter: {
				{Id: "witchling", Object: newCharacter("witchling-star-witch")},
				{Id: "none", Object: newCharacter("")},
				{Id: "missing", Object: newCharacter("no-such-sign")},
			},
		},
		starSigns: []*wh.GenStarSign{{Name: "The Witchling Star", MinRoll: 96, MaxRoll: 101, Outcomes: []*wh.GenStarSignOutcome{
			{Id: "witchling-star-witch", Name: "Witch!", MinRoll: 10, MaxRoll: 11, Attributes: wh.Attributes{S: -5}, Talent: "talent1"},
		}}},
	}

	s := newTestWhService(t, db)
	result, err := s.Get(context.Background(), wh.WhTypeCharacter, &auth.Claims{Id: "user1"}, true, false, wh.WhFilter{})
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	want := &wh.CharacterStarSign{Id: "witchling-star-witch", Name: "The Witchling Star", OutcomeName: "Witch!", Attributes: wh.Attributes{S: -5}}
	if got := result[0].Object.(*wh.CharacterFull).StarSign; !reflect.DeepEqual(got, want) {
		t.Errorf("witchling: expected %v, got %v", want, got)
	}
	for _, i := range []int{1, 2} {
		if got := result[i].Object.(*wh.CharacterFull).StarSign; got != nil {
			t.Errorf("%s: expected no star sign, got %v", result[i].Id, got)
		}
	}
}

// newMockCareer returns a copy of a valid mock career with the given income skill.
func newMockCareer(incomeSkill string) *wh.Career {
	career := *mock_data.NewMockCareers()[0].Object.(*wh.Career)
	career.IncomeSkill = incomeSkill
	return &career
}

func TestCreateCareerValidatesIncomeSkill(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	level1Skill := newMockCareer("").Level1.Skills[0]
	notInLevel1 := "eeeeeeeeeeeeeeeeeeeeeeee"

	for name, tc := range map[string]struct {
		editions map[wh.Edition]wh.WhObject
		wantErr  bool
	}{
		"4e without income skill":      {map[wh.Edition]wh.WhObject{wh.Edition4e: newMockCareer("")}, false},
		"4e with level 1 income skill": {map[wh.Edition]wh.WhObject{wh.Edition4e: newMockCareer(level1Skill)}, false},
		"4e income skill not in level": {map[wh.Edition]wh.WhObject{wh.Edition4e: newMockCareer(notInLevel1)}, true},
		"5e without income skill":      {map[wh.Edition]wh.WhObject{wh.Edition5e: newMockCareer("")}, false},
		"5e with level 1 income skill": {map[wh.Edition]wh.WhObject{wh.Edition5e: newMockCareer(level1Skill)}, false},
		"5e income skill not in level": {map[wh.Edition]wh.WhObject{wh.Edition5e: newMockCareer(notInLevel1)}, true},
		"invalid in one of two editions": {map[wh.Edition]wh.WhObject{
			wh.Edition4e: newMockCareer(""), wh.Edition5e: newMockCareer(notInLevel1),
		}, true},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := s.Create(context.Background(), wh.WhTypeCareer, &wh.Wh{Editions: tc.editions}, &auth.Claims{Id: "user1"})
			if tc.wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected ErrInvalidArguments, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestCreateCareerValidatesSpeciesPerEdition(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	withGnome := newMockCareer("")
	withGnome.Species = []wh.CareerSpecies{wh.CareerSpeciesHuman, wh.CareerSpeciesGnome}

	_, err := s.Create(context.Background(), wh.WhTypeCareer, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: withGnome}}, &auth.Claims{Id: "user1"})
	if err != nil {
		t.Errorf("4e: expected no error, got %v", err)
	}

	_, err = s.Create(context.Background(), wh.WhTypeCareer, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition5e: withGnome}}, &auth.Claims{Id: "user1"})
	if !errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "not available in 5e") {
		t.Errorf("5e: expected species error, got %v", err)
	}
}

func TestCreateTalentMaxRankLimit(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	newTalent := func(maxRank int) *wh.Talent {
		talent := *mock_data.NewMockTalents()[0].Object.(*wh.Talent)
		talent.Attribute, talent.Attribute2, talent.MaxRank, talent.Tests = wh.AttNone, wh.AttNone, maxRank, ""
		return &talent
	}

	for _, e := range wh.Editions {
		for maxRank, wantErr := range map[int]bool{999: false, 1000: true} {
			t.Run(fmt.Sprintf("%s %d", e, maxRank), func(t *testing.T) {
				_, err := s.Create(context.Background(), wh.WhTypeTalent, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{e: newTalent(maxRank)}}, &auth.Claims{Id: "user1"})
				if wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
					t.Errorf("expected ErrInvalidArguments, got %v", err)
				}
				if !wantErr && err != nil {
					t.Errorf("expected no error, got %v", err)
				}
			})
		}
	}
}

func TestCreateTalentValidatesMaxRankPerEdition(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	withBonus := *mock_data.NewMockTalents()[0].Object.(*wh.Talent)
	withBonus.Tests = ""

	_, err := s.Create(context.Background(), wh.WhTypeTalent, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: &withBonus}}, &auth.Claims{Id: "user1"})
	if err != nil {
		t.Errorf("4e: expected no error, got %v", err)
	}

	_, err = s.Create(context.Background(), wh.WhTypeTalent, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition5e: &withBonus}}, &auth.Claims{Id: "user1"})
	if !errors.Is(err, domain.ErrInvalidArguments) || !strings.Contains(err.Error(), "characteristic-based max rank") {
		t.Errorf("5e: expected max rank error, got %v", err)
	}
}

func TestCreateTraitAndMutationAcceptEffectsInBothEditions(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	trait := *mock_data.NewMockTraits()[0].Object.(*wh.Trait)
	trait.Modifiers.Effects = []wh.EffectType{wh.EffectTypeSturdy}
	mutation := *mock_data.NewMockMutations()[0].Object.(*wh.Mutation)
	mutation.Modifiers.Effects = []wh.EffectType{wh.EffectTypeStrongBack}

	for typ, obj := range map[wh.WhType]wh.WhObject{wh.WhTypeTrait: &trait, wh.WhTypeMutation: &mutation} {
		t.Run(string(typ), func(t *testing.T) {
			for _, edition := range []wh.Edition{wh.Edition4e, wh.Edition5e} {
				_, err := s.Create(context.Background(), typ, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{edition: obj}}, &auth.Claims{Id: "user1"})
				if err != nil {
					t.Errorf("%s: expected no error, got %v", edition, err)
				}
			}
		})
	}
}

func TestIdValuesToIds(t *testing.T) {
	items := []wh.IdValue{{Id: "trait-1", Value: "Elves"}, {Id: "trait-1", Value: "Dwarfs"}, {Id: "trait-2", Value: ""}}

	want := []string{"trait-1", "trait-1", "trait-2"}
	got := idValuesToIds(items)

	if !reflect.DeepEqual(got, want) {
		t.Errorf("idValuesToIds() = %v, want %v", got, want)
	}
}

func TestCreateValidatesValues(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	propertyId := mock_data.NewMockProperties()[0].Id
	traitId := mock_data.NewMockTraits()[0].Id

	newItem := func(properties []wh.IdValue) *wh.Wh {
		item := *mock_data.NewMockItems()[0].Object.(*wh.Item)
		item.Properties = properties
		return &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: &item}}
	}
	newCharacter := func(traits []wh.IdValue) *wh.Wh {
		character := newMockCharacter(wh.Edition4e)
		character.Traits = traits
		return &wh.Wh{Object: character}
	}

	for name, tc := range map[string]struct {
		typ     wh.WhType
		w       *wh.Wh
		wantErr bool
	}{
		"item property with value":       {wh.WhTypeItem, newItem([]wh.IdValue{{Id: propertyId, Value: "1d10"}}), false},
		"item property twice":            {wh.WhTypeItem, newItem([]wh.IdValue{{Id: propertyId, Value: "1"}, {Id: propertyId, Value: "2"}}), true},
		"item property value too long":   {wh.WhTypeItem, newItem([]wh.IdValue{{Id: propertyId, Value: strings.Repeat("a", 21)}}), true},
		"character trait twice":          {wh.WhTypeCharacter, newCharacter([]wh.IdValue{{Id: traitId, Value: "Elves"}, {Id: traitId, Value: "Dwarfs"}}), false},
		"character trait value too long": {wh.WhTypeCharacter, newCharacter([]wh.IdValue{{Id: traitId, Value: strings.Repeat("a", 21)}}), true},
		"character trait invalid id":     {wh.WhTypeCharacter, newCharacter([]wh.IdValue{{Id: "bad", Value: ""}}), true},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := s.Create(context.Background(), tc.typ, tc.w, &auth.Claims{Id: "user1"})
			if tc.wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected validation error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestIdNumberValuesToIds(t *testing.T) {
	items := []wh.IdNumberValue{{Id: "item-1", Number: 1, Value: "Axe"}, {Id: "item-1", Number: 2}, {Id: "item-2", Number: 1}}

	want := []string{"item-1", "item-1", "item-2"}
	got := idNumberValuesToIds(items)

	if !reflect.DeepEqual(got, want) {
		t.Errorf("idNumberValuesToIds() = %v, want %v", got, want)
	}
}

func TestCreateValidatesCharacterTrappingValues(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	itemId := mock_data.NewMockItems()[0].Id

	newCharacter := func(items []wh.IdNumberValue) *wh.Wh {
		character := newMockCharacter(wh.Edition4e)
		character.CarriedItems = items
		return &wh.Wh{Object: character}
	}

	for name, tc := range map[string]struct {
		items   []wh.IdNumberValue
		wantErr bool
	}{
		"no value":                    {[]wh.IdNumberValue{{Id: itemId, Number: 1}}, false},
		"same item, different values": {[]wh.IdNumberValue{{Id: itemId, Number: 1}, {Id: itemId, Number: 2, Value: "Axe"}}, false},
		"value of 40 characters":      {[]wh.IdNumberValue{{Id: itemId, Number: 1, Value: strings.Repeat("a", 40)}}, false},
		"value too long":              {[]wh.IdNumberValue{{Id: itemId, Number: 1, Value: strings.Repeat("a", 41)}}, true},
		"value with <>":               {[]wh.IdNumberValue{{Id: itemId, Number: 1, Value: "<b>"}}, true},
		"number 0":                    {[]wh.IdNumberValue{{Id: itemId, Number: 0}}, true},
		"invalid id":                  {[]wh.IdNumberValue{{Id: "bad", Number: 1}}, true},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := s.Create(context.Background(), wh.WhTypeCharacter, newCharacter(tc.items), &auth.Claims{Id: "user1"})
			if tc.wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected validation error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}

func TestCreateCareerValidatesTrappings(t *testing.T) {
	s := newTestWhService(t, &fakeWhDb{})
	bow := mock_data.NewMockItems()[0].Id
	arrow := mock_data.NewMockItems()[1].Id
	one := func(number string) []wh.CareerTrapping { return []wh.CareerTrapping{{Id: bow, Number: number}} }
	entry := func(options ...[]wh.CareerTrapping) wh.CareerTrappingEntry {
		return wh.CareerTrappingEntry{Options: options}
	}
	many := func(n int) []wh.CareerTrappingEntry {
		entries := make([]wh.CareerTrappingEntry, n)
		for i := range entries {
			entries[i] = entry(one("1"))
		}
		return entries
	}

	for name, tc := range map[string]struct {
		trappings []wh.CareerTrappingEntry
		money     []wh.CareerMoney
		wantErr   bool
	}{
		"none":                      {nil, nil, false},
		"single trapping":           {[]wh.CareerTrappingEntry{entry(one("1"))}, nil, false},
		"bundle":                    {[]wh.CareerTrappingEntry{entry([]wh.CareerTrapping{{Id: bow, Number: "1"}, {Id: arrow, Number: "10"}})}, nil, false},
		"choice":                    {[]wh.CareerTrappingEntry{entry(one("1"), one("2"))}, nil, false},
		"dice":                      {[]wh.CareerTrappingEntry{entry(one("1d10"))}, nil, false},
		"dice with modifier":        {[]wh.CareerTrappingEntry{entry(one("2d6+3")), entry(one("1d10-1"))}, nil, false},
		"value":                     {[]wh.CareerTrappingEntry{entry([]wh.CareerTrapping{{Id: bow, Number: "1", Value: strings.Repeat("a", 40)}})}, nil, false},
		"money":                     {nil, []wh.CareerMoney{{Coin: wh.CareerCoinGold, Number: "20"}, {Coin: wh.CareerCoinBrass, Number: "3d10"}}, false},
		"100 entries":               {many(100), nil, false},
		"101 entries":               {many(101), nil, true},
		"no options":                {[]wh.CareerTrappingEntry{entry()}, nil, true},
		"empty option":              {[]wh.CareerTrappingEntry{entry([]wh.CareerTrapping{})}, nil, true},
		"number 0":                  {[]wh.CareerTrappingEntry{entry(one("0"))}, nil, true},
		"empty number":              {[]wh.CareerTrappingEntry{entry(one(""))}, nil, true},
		"dice without count":        {[]wh.CareerTrappingEntry{entry(one("d10"))}, nil, true},
		"number with modifier":      {[]wh.CareerTrappingEntry{entry(one("10+2"))}, nil, true},
		"invalid id":                {[]wh.CareerTrappingEntry{entry([]wh.CareerTrapping{{Id: "bad", Number: "1"}})}, nil, true},
		"value too long":            {[]wh.CareerTrappingEntry{entry([]wh.CareerTrapping{{Id: bow, Number: "1", Value: strings.Repeat("a", 41)}})}, nil, true},
		"unknown coin":              {nil, []wh.CareerMoney{{Coin: "copper", Number: "1"}}, true},
		"money with invalid number": {nil, []wh.CareerMoney{{Coin: wh.CareerCoinSilver, Number: "1x"}}, true},
	} {
		t.Run(name, func(t *testing.T) {
			career := newMockCareer("")
			career.Level2.Trappings = tc.trappings
			career.Level2.Money = tc.money
			_, err := s.Create(context.Background(), wh.WhTypeCareer, &wh.Wh{Editions: map[wh.Edition]wh.WhObject{wh.Edition5e: career}}, &auth.Claims{Id: "user1"})
			if tc.wantErr && !errors.Is(err, domain.ErrInvalidArguments) {
				t.Errorf("expected validation error, got %v", err)
			}
			if !tc.wantErr && err != nil {
				t.Errorf("expected no error, got %v", err)
			}
		})
	}
}
