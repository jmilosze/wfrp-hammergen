package mongodb

import (
	"context"
	"fmt"

	"github.com/jmilosze/wfrp-hammergen-go/internal"
	"go.mongodb.org/mongo-driver/v2/event"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type DbService struct {
	Client *mongo.Client
	DbName string
}

func NewDbService(uri string, dbName string) (*DbService, error) {
	client, err := mongo.Connect(options.Client().ApplyURI(uri).SetMonitor(dbReadsMonitor()))
	if err != nil {
		return nil, fmt.Errorf("failed to connect to mongodb: %w", err)
	}

	return &DbService{Client: client, DbName: dbName}, nil
}

// dbReadsMonitor adds each reply to the DbReads of the request that sent the command. Server heartbeats are not
// commands and are not counted.
func dbReadsMonitor() *event.CommandMonitor {
	return &event.CommandMonitor{
		Succeeded: func(ctx context.Context, e *event.CommandSucceededEvent) {
			if reads, ok := internal.DbReadsFromContext(ctx); ok {
				reads.Add(len(e.Reply))
			}
		},
	}
}

func (db *DbService) Disconnect() error {
	if err := db.Client.Disconnect(context.TODO()); err != nil {
		return fmt.Errorf("failed to disconnect from mongodb: %w", err)
	}
	return nil
}
