package internal

import (
	"context"
	"sync/atomic"
)

// DbReads counts the MongoDB replies of one request (HG-50: measuring data transfer from Atlas). Bytes are the
// uncompressed reply documents, so they overstate the transfer once network compression is on.
type DbReads struct {
	bytes    atomic.Int64
	commands atomic.Int64
}

func (r *DbReads) Add(replyBytes int) {
	r.bytes.Add(int64(replyBytes))
	r.commands.Add(1)
}

func (r *DbReads) Bytes() int64 {
	return r.bytes.Load()
}

func (r *DbReads) Commands() int64 {
	return r.commands.Load()
}

func ContextWithDbReads(ctx context.Context, r *DbReads) context.Context {
	return context.WithValue(ctx, dbReadsContextKey, r)
}

func DbReadsFromContext(ctx context.Context) (*DbReads, bool) {
	r, ok := ctx.Value(dbReadsContextKey).(*DbReads)
	return r, ok
}
