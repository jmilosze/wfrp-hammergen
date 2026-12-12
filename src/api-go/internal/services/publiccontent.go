package services

import (
	"context"
	"maps"
	"slices"
	"sync"
	"time"

	wh "github.com/jmilosze/wfrp-hammergen-go/internal/domain/warhammer"
)

// expiringCache keeps one loaded value per key until ttl has passed since its load or the key is cleared (HG-50:
// public content is the same for every user, so each API instance reads it once per ttl). Every API instance has its
// own cache. Values are shared between requests and must not be modified.
type expiringCache[K comparable, V any] struct {
	ttl     time.Duration
	now     func() time.Time
	load    func(ctx context.Context, key K) (V, error)
	mu      sync.Mutex
	entries map[K]*expiringEntry[V]
}

type expiringEntry[V any] struct {
	// mu is held while loading, so simultaneous requests wait for one load.
	mu       sync.Mutex
	value    V
	loadedAt time.Time
	loaded   bool
}

func newExpiringCache[K comparable, V any](ttl time.Duration, now func() time.Time, load func(ctx context.Context, key K) (V, error)) *expiringCache[K, V] {
	return &expiringCache[K, V]{ttl: ttl, now: now, load: load, entries: map[K]*expiringEntry[V]{}}
}

func (c *expiringCache[K, V]) entry(key K) *expiringEntry[V] {
	c.mu.Lock()
	defer c.mu.Unlock()
	entry, ok := c.entries[key]
	if !ok {
		entry = &expiringEntry[V]{}
		c.entries[key] = entry
	}
	return entry
}

func (c *expiringCache[K, V]) get(ctx context.Context, key K) (V, error) {
	entry := c.entry(key)
	entry.mu.Lock()
	defer entry.mu.Unlock()

	if !entry.loaded || c.now().Sub(entry.loadedAt) >= c.ttl {
		start := c.now()
		value, err := c.load(ctx, key)
		if err != nil {
			var zero V
			return zero, err
		}
		entry.value, entry.loadedAt, entry.loaded = value, start, true
	}
	return entry.value, nil
}

// clear makes the next get load the key again; a load in progress finishes first.
func (c *expiringCache[K, V]) clear(key K) {
	entry := c.entry(key)
	entry.mu.Lock()
	defer entry.mu.Unlock()
	entry.loaded = false
}

func loadPublicContent(db wh.WhDbService) func(ctx context.Context, t wh.WhType) ([]*wh.Wh, error) {
	return func(ctx context.Context, t wh.WhType) ([]*wh.Wh, error) {
		whs, err := db.RetrievePublic(ctx, t)
		if err != nil {
			return nil, err
		}
		for _, v := range whs {
			v.Init()
		}
		return whs, nil
	}
}

// matchingPublic gives the cached public documents that pass the filter, with only the filter's edition variant when
// it has one. The variants are the cached objects.
func matchingPublic(docs []*wh.Wh, filter wh.WhFilter) []*wh.Wh {
	result := make([]*wh.Wh, 0)
	for _, doc := range docs {
		if len(filter.WhIds) != 0 && !slices.Contains(filter.WhIds, doc.Id) {
			continue
		}
		w := &wh.Wh{Id: doc.Id, OwnerId: doc.OwnerId, Visibility: doc.Visibility, ModifiedOn: doc.ModifiedOn}
		if filter.Edition == "" {
			w.Editions = maps.Clone(doc.Editions)
		} else {
			variant, ok := doc.Editions[filter.Edition]
			if !ok {
				continue
			}
			if career, ok := variant.(*wh.Career); ok && !careerMatches(career, filter) {
				continue
			}
			w.Editions = map[wh.Edition]wh.WhObject{filter.Edition: variant}
		}
		result = append(result, w)
	}
	return result
}

// careerMatches applies the career filters as the database query does: some existing level lists one of the skills,
// and some existing level lists one of the talents.
func careerMatches(career *wh.Career, filter wh.WhFilter) bool {
	levels := []wh.CareerLevel{career.Level1, career.Level2, career.Level3, career.Level4, career.Level5}
	hasAny := func(ids []string, levelIds func(wh.CareerLevel) []string) bool {
		if len(ids) == 0 {
			return true
		}
		for _, level := range levels {
			if level.Exists && slices.ContainsFunc(levelIds(level), func(id string) bool { return slices.Contains(ids, id) }) {
				return true
			}
		}
		return false
	}
	return hasAny(filter.SkillIds, func(l wh.CareerLevel) []string { return l.Skills }) &&
		hasAny(filter.TalentIds, func(l wh.CareerLevel) []string { return l.Talents })
}
