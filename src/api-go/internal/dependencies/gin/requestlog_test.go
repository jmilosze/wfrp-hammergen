package gin

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jmilosze/wfrp-hammergen-go/internal"
	"github.com/stretchr/testify/require"
)

func captureLogs(t *testing.T) *bytes.Buffer {
	var buf bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })
	return &buf
}

func TestRequestLogLogsDbReadsOfTheRequest(t *testing.T) {
	logs := captureLogs(t)
	gin.SetMode(gin.TestMode)
	router := NewRouter(time.Second, false)
	router.GET("/api/wh/:type", func(c *gin.Context) {
		trace, ok := internal.TraceFromContext(c.Request.Context())
		require.True(t, ok)
		require.Equal(t, "trace-1/span;o=1", trace)

		reads, ok := internal.DbReadsFromContext(c.Request.Context())
		require.True(t, ok)
		reads.Add(1000)
		reads.Add(24)
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest("GET", "/api/wh/item?edition=4e&full=true", nil)
	req.Header.Set("X-Cloud-Trace-Context", "trace-1/span;o=1")
	router.ServeHTTP(httptest.NewRecorder(), req)

	var entry map[string]any
	require.NoError(t, json.Unmarshal(logs.Bytes(), &entry))
	require.Equal(t, "db reads", entry["msg"])
	require.Equal(t, "GET", entry["method"])
	require.Equal(t, "/api/wh/:type", entry["route"])
	require.Equal(t, "4e", entry["edition"])
	require.Equal(t, "true", entry["full"])
	require.Equal(t, float64(http.StatusOK), entry["status"])
	require.Equal(t, float64(1024), entry["dbBytes"])
	require.Equal(t, float64(2), entry["dbCommands"])
}

func TestRequestLogSkipsRequestsWithoutDbReads(t *testing.T) {
	logs := captureLogs(t)
	gin.SetMode(gin.TestMode)
	router := NewRouter(time.Second, false)
	router.GET("/api/keepwarm", func(c *gin.Context) { c.Status(http.StatusOK) })

	router.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/api/keepwarm", nil))

	require.Empty(t, logs.String())
}
