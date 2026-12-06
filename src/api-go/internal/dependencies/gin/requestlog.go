package gin

import (
	"log/slog"

	"github.com/gin-gonic/gin"
	"github.com/jmilosze/wfrp-hammergen-go/internal"
)

// RequestLog puts the Cloud Trace header and a DbReads counter into the request context, and after the request logs
// how much it read from MongoDB (HG-50). It must come before the timeout middleware, which runs the handlers on a copy
// of the context.
func RequestLog() gin.HandlerFunc {
	return func(c *gin.Context) {
		reads := &internal.DbReads{}
		ctx := internal.ContextWithTrace(c.Request.Context(), c.GetHeader("X-Cloud-Trace-Context"))
		ctx = internal.ContextWithDbReads(ctx, reads)
		c.Request = c.Request.WithContext(ctx)

		c.Next()

		if reads.Commands() == 0 {
			return
		}
		slog.InfoContext(ctx, "db reads",
			"method", c.Request.Method,
			"route", c.FullPath(),
			"edition", c.Query("edition"),
			"full", c.Query("full"),
			"status", c.Writer.Status(),
			"dbBytes", reads.Bytes(),
			"dbCommands", reads.Commands(),
		)
	}
}
