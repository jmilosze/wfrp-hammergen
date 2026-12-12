package services

import (
	"context"
	"maps"
	"slices"
	"sync"
	"testing"
	"time"

	"github.com/jmilosze/wfrp-hammergen-go/internal/domain/auth"
	wh "github.com/jmilosze/wfrp-hammergen-go/internal/domain/warhammer"
	"github.com/jmilosze/wfrp-hammergen-go/test/mock_data"
	"github.com/stretchr/testify/require"
)

// countingWhDb keeps documents in memory and counts the reads of public content and generation props.
type countingWhDb struct {
	wh.WhDbService
	mu            sync.Mutex
	docs          map[wh.WhType][]*wh.Wh
	genProps      map[wh.Edition]*wh.GenProps
	publicLoads   map[wh.WhType]int
	genPropsLoads map[wh.Edition]int
	retrieves     []wh.WhFilter
}

func newCountingWhDb(docs map[wh.WhType][]*wh.Wh) *countingWhDb {
	return &countingWhDb{docs: docs, publicLoads: map[wh.WhType]int{}, genPropsLoads: map[wh.Edition]int{}}
}

func (f *countingWhDb) RetrievePublic(_ context.Context, t wh.WhType) ([]*wh.Wh, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.publicLoads[t]++
	result := make([]*wh.Wh, 0)
	for _, w := range f.docs[t] {
		if w.Visibility == wh.VisibilityPublic {
			result = append(result, w)
		}
	}
	return result, nil
}

func (f *countingWhDb) Retrieve(_ context.Context, t wh.WhType, _ []string, _ []string, filter wh.WhFilter) ([]*wh.Wh, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.retrieves = append(f.retrieves, filter)
	result := make([]*wh.Wh, 0)
	for _, w := range f.docs[t] {
		if filter.ExcludePublic && w.Visibility == wh.VisibilityPublic {
			continue
		}
		if len(filter.WhIds) != 0 && !slices.Contains(filter.WhIds, w.Id) {
			continue
		}
		if filter.Edition != "" && w.Editions[filter.Edition] == nil {
			continue
		}
		result = append(result, w)
	}
	return result, nil
}

func (f *countingWhDb) Delete(_ context.Context, _ wh.WhType, _ wh.Edition, _ string, _ string) error {
	return nil
}

func (f *countingWhDb) RetrieveGenerationProps(_ context.Context, e wh.Edition) (*wh.GenProps, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.genPropsLoads[e]++
	return f.genProps[e], nil
}

type testClock struct{ now time.Time }

func (c *testClock) Now() time.Time { return c.now }

func newCachingTestWhService(db wh.WhDbService) (*WhService, *testClock) {
	clock := &testClock{now: time.Date(2026, 12, 12, 12, 0, 0, 0, time.UTC)}
	return NewWhService(nil, db, time.Hour, clock.Now), clock
}

func skillDoc(id string, visibility wh.Visibility, editions ...wh.Edition) *wh.Wh {
	variants := map[wh.Edition]wh.WhObject{}
	for _, e := range editions {
		variants[e] = &wh.Skill{Name: id + " " + string(e)}
	}
	return &wh.Wh{Id: id, OwnerId: "admin", Visibility: visibility, Editions: variants}
}

func ids(whs []*wh.Wh) []string {
	result := make([]string, 0, len(whs))
	for _, w := range whs {
		result = append(result, w.Id)
	}
	slices.Sort(result)
	return result
}

var (
	userClaims      = &auth.Claims{Id: "user1"}
	anonymousClaims = &auth.Claims{Id: "anonymous", SharedAccounts: []string{}}
	adminClaims     = &auth.Claims{Id: "admin", Admin: true}
)

func TestGetServesPublicContentFromMemory(t *testing.T) {
	own := skillDoc("own", wh.VisibilityPrivate, wh.Edition4e)
	own.OwnerId = "user1"
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeSkill: {
		skillDoc("both", wh.VisibilityPublic, wh.Edition4e, wh.Edition5e),
		skillDoc("only5e", wh.VisibilityPublic, wh.Edition5e),
		own,
	}})
	s, _ := newCachingTestWhService(db)
	ctx := context.Background()

	for range 2 {
		got, err := s.Get(ctx, wh.WhTypeSkill, userClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
		require.NoError(t, err)
		require.Equal(t, []string{"both", "own"}, ids(got))
		for _, w := range got {
			require.Equal(t, []wh.Edition{wh.Edition4e}, slices.Collect(maps.Keys(w.Editions)))
		}
	}

	require.Equal(t, 1, db.publicLoads[wh.WhTypeSkill])
	require.Len(t, db.retrieves, 2)
	for _, filter := range db.retrieves {
		require.True(t, filter.ExcludePublic)
	}
}

func TestGetWithoutEditionGivesAllVariantsOfPublicContent(t *testing.T) {
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeSkill: {skillDoc("both", wh.VisibilityPublic, wh.Edition4e, wh.Edition5e)}})
	s, _ := newCachingTestWhService(db)

	got, err := s.Get(context.Background(), wh.WhTypeSkill, userClaims, false, true, wh.WhFilter{WhIds: []string{"both"}})
	require.NoError(t, err)
	require.Len(t, got[0].Editions, 2)
}

func TestGetForAnonymousNeedsNoDatabaseQuery(t *testing.T) {
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeSkill: {skillDoc("public", wh.VisibilityPublic, wh.Edition4e)}})
	s, _ := newCachingTestWhService(db)

	got, err := s.Get(context.Background(), wh.WhTypeSkill, anonymousClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
	require.NoError(t, err)
	require.Equal(t, []string{"public"}, ids(got))
	require.Empty(t, db.retrieves)
}

func TestPublicContentReloadsAfterTtl(t *testing.T) {
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeSkill: {skillDoc("public", wh.VisibilityPublic, wh.Edition4e)}})
	s, clock := newCachingTestWhService(db)
	ctx := context.Background()
	get := func() {
		_, err := s.Get(ctx, wh.WhTypeSkill, anonymousClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
		require.NoError(t, err)
	}

	get()
	clock.now = clock.now.Add(59 * time.Minute)
	get()
	require.Equal(t, 1, db.publicLoads[wh.WhTypeSkill])

	clock.now = clock.now.Add(time.Minute)
	get()
	require.Equal(t, 2, db.publicLoads[wh.WhTypeSkill])
}

func TestAdminReadsFromDatabaseAndClearsAfterWrite(t *testing.T) {
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeSkill: {skillDoc("public", wh.VisibilityPublic, wh.Edition4e)}})
	s, _ := newCachingTestWhService(db)
	ctx := context.Background()

	_, err := s.Get(ctx, wh.WhTypeSkill, anonymousClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
	require.NoError(t, err)

	got, err := s.Get(ctx, wh.WhTypeSkill, adminClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
	require.NoError(t, err)
	require.Equal(t, []string{"public"}, ids(got))
	require.Equal(t, []wh.WhFilter{{Edition: wh.Edition4e}}, db.retrieves)
	require.Equal(t, 1, db.publicLoads[wh.WhTypeSkill])

	require.NoError(t, s.Delete(ctx, wh.WhTypeSkill, "", "public", adminClaims))
	_, err = s.Get(ctx, wh.WhTypeSkill, anonymousClaims, false, false, wh.WhFilter{Edition: wh.Edition4e})
	require.NoError(t, err)
	require.Equal(t, 2, db.publicLoads[wh.WhTypeSkill])
}

func TestCareerFiltersOnPublicContent(t *testing.T) {
	career := func(id string, level2Exists bool) *wh.Wh {
		c := &wh.Career{
			Level1: wh.CareerLevel{Exists: true, Skills: []string{"s1"}, Talents: []string{"t1"}},
			Level2: wh.CareerLevel{Exists: level2Exists, Skills: []string{"s2"}, Talents: []string{"t2"}},
		}
		return &wh.Wh{Id: id, Visibility: wh.VisibilityPublic, Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: c}}
	}
	db := newCountingWhDb(map[wh.WhType][]*wh.Wh{wh.WhTypeCareer: {career("twoLevels", true), career("oneLevel", false)}})
	s, _ := newCachingTestWhService(db)

	for name, tc := range map[string]struct {
		filter wh.WhFilter
		want   []string
	}{
		"skill of level 1":           {wh.WhFilter{SkillIds: []string{"s1"}}, []string{"oneLevel", "twoLevels"}},
		"skill of an existing level": {wh.WhFilter{SkillIds: []string{"s2", "other"}}, []string{"twoLevels"}},
		"skill and talent":           {wh.WhFilter{SkillIds: []string{"s1"}, TalentIds: []string{"t2"}}, []string{"twoLevels"}},
		"no match":                   {wh.WhFilter{TalentIds: []string{"other"}}, []string{}},
	} {
		t.Run(name, func(t *testing.T) {
			tc.filter.Edition = wh.Edition4e
			got, err := s.Get(context.Background(), wh.WhTypeCareer, anonymousClaims, false, false, tc.filter)
			require.NoError(t, err)
			require.Equal(t, tc.want, ids(got))
		})
	}
}

func TestGenerationPropsAreCachedAnd5eGetsStarSigns(t *testing.T) {
	starSigns := []*wh.GenStarSign{{Name: "Wymund the Anchorite"}}
	db := newCountingWhDb(nil)
	db.genProps = map[wh.Edition]*wh.GenProps{
		wh.Edition4e: {Name: "generationProps", StarSigns: starSigns},
		wh.Edition5e: {Name: "generationProps5e"},
	}
	s, _ := newCachingTestWhService(db)
	ctx := context.Background()

	for range 2 {
		got, err := s.GetGenerationProps(ctx, wh.Edition5e)
		require.NoError(t, err)
		require.Equal(t, "generationProps5e", got.Name)
		require.Equal(t, starSigns, got.StarSigns)
	}
	require.Nil(t, db.genProps[wh.Edition5e].StarSigns)
	require.Equal(t, map[wh.Edition]int{wh.Edition4e: 1, wh.Edition5e: 1}, db.genPropsLoads)
}

// Full items and characters are built from the shared cached objects; run with -race to catch writes to them.
func TestConcurrentFullReadsShareCachedContent(t *testing.T) {
	docs := map[wh.WhType][]*wh.Wh{}
	for t, mocks := range map[wh.WhType][]*wh.Wh{
		wh.WhTypeMutation: mock_data.NewMockMutations(),
		wh.WhTypeSpell:    mock_data.NewMockSpells(),
		wh.WhTypePrayer:   mock_data.NewMockPrayers(),
		wh.WhTypeProperty: mock_data.NewMockProperties(),
		wh.WhTypeItem:     mock_data.NewMockItems(),
		wh.WhTypeTalent:   mock_data.NewMockTalents(),
		wh.WhTypeSkill:    mock_data.NewMockSkills(),
		wh.WhTypeCareer:   mock_data.NewMockCareers(),
		wh.WhTypeTrait:    mock_data.NewMockTraits(),
		wh.WhTypeRune:     mock_data.NewMockRunes(),
	} {
		for _, m := range mocks {
			docs[t] = append(docs[t], &wh.Wh{Id: m.Id, OwnerId: "admin", Visibility: wh.VisibilityPublic, Editions: map[wh.Edition]wh.WhObject{wh.Edition4e: m.Object}})
		}
	}
	docs[wh.WhTypeCharacter] = mock_data.NewMockCharacter()
	db := newCountingWhDb(docs)
	db.genProps = map[wh.Edition]*wh.GenProps{wh.Edition4e: mock_data.NewMockGenProps()}
	s, _ := newCachingTestWhService(db)
	characterClaims := &auth.Claims{Id: docs[wh.WhTypeCharacter][0].OwnerId}

	var wg sync.WaitGroup
	for range 8 {
		wg.Go(func() {
			_, err := s.Get(context.Background(), wh.WhTypeCharacter, characterClaims, true, false, wh.WhFilter{})
			require.NoError(t, err)
		})
		wg.Go(func() {
			_, err := s.Get(context.Background(), wh.WhTypeItem, anonymousClaims, true, false, wh.WhFilter{Edition: wh.Edition4e})
			require.NoError(t, err)
		})
	}
	wg.Wait()
}
