package mongodb

import (
	"context"
	"fmt"
	"testing"

	"github.com/jmilosze/wfrp-hammergen-go/internal"
	"github.com/jmilosze/wfrp-hammergen-go/internal/domain/warhammer"
	"github.com/stretchr/testify/require"
)

// More documents than MongoDB's first batch of 101, so the cursor needs a getMore, which must count as well.
func TestDbReadsCountsRepliesOfTheRequest(t *testing.T) {
	s := newTestWhDbService(t)
	for i := range 102 {
		_, err := s.Create(context.Background(), warhammer.WhTypeMutation, newTestMutation(fmt.Sprintf("7000000000000000000%05d", i), "counted", warhammer.VisibilityPublic, warhammer.Edition4e))
		require.NoError(t, err)
	}

	reads := &internal.DbReads{}
	ctx := internal.ContextWithDbReads(context.Background(), reads)
	found, err := s.Retrieve(ctx, warhammer.WhTypeMutation, nil, nil, warhammer.WhFilter{Edition: warhammer.Edition4e})
	require.NoError(t, err)
	require.Len(t, found, 102)

	require.Equal(t, int64(2), reads.Commands())
	require.Greater(t, reads.Bytes(), int64(102*len("counted 4e")))
}
