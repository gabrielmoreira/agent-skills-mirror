package volimg

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
	"time"
)

// Local disk-backed BlockStore fixture; production index encoding, building,
// hashing, persistence, decoding and directory enumeration are not replaced.
type evidenceDisk struct {
	*MemStore
	dir                       string
	meta, files, blocks, puts atomic.Int64
}

func (s *evidenceDisk) GetMeta(_ context.Context, k Kind, org, sha string) ([]byte, error) {
	s.meta.Add(1)
	return os.ReadFile(filepath.Join(s.dir, ObjectKey(org, k, sha)))
}
func (s *evidenceDisk) PutMeta(_ context.Context, k Kind, org string, b []byte) (string, bool, error) {
	sha := Sum(b).String()
	p := filepath.Join(s.dir, ObjectKey(org, k, sha))
	if e := os.MkdirAll(filepath.Dir(p), 0700); e != nil {
		return "", false, e
	}
	s.puts.Add(1)
	return sha, true, os.WriteFile(p, b, 0600)
}
func (s *evidenceDisk) GetFile(_ context.Context, k string) ([]byte, error) {
	s.files.Add(1)
	return os.ReadFile(filepath.Join(s.dir, k))
}
func (s *evidenceDisk) PutFile(_ context.Context, k string, b []byte) error {
	p := filepath.Join(s.dir, k)
	if e := os.MkdirAll(filepath.Dir(p), 0700); e != nil {
		return e
	}
	s.puts.Add(1)
	return os.WriteFile(p, b, 0600)
}
func (s *evidenceDisk) Get(context.Context, string, string) ([]byte, error) {
	s.blocks.Add(1)
	return nil, fmt.Errorf("content reads forbidden in listing benchmark")
}
func TestColdConfigIndexEvidence(t *testing.T) {
	ctx := context.Background()
	for run := 0; run < 5; run++ {
		s := &evidenceDisk{MemStore: NewMemStore(), dir: t.TempDir()}
		ops := []EntryOp{{Entry: &Entry{Path: "", Type: TypeDir, Ino: 1, Mode: 0755, Nlink: 1}}}
		for d := 0; d < 30; d++ {
			ops = append(ops, EntryOp{Entry: &Entry{Path: fmt.Sprintf("dir%02d", d), Type: TypeDir, Ino: uint64(d + 2), Mode: 0755, Nlink: 1}})
		}
		for i := 0; i < 602; i++ {
			ops = append(ops, EntryOp{Entry: &Entry{Path: fmt.Sprintf("dir%02d/file%04d.yaml", i%30, i), Type: TypeFile, Ino: uint64(i + 32), Mode: 0644, Nlink: 1, Size: 1024, MtimeNs: int64(run + 1)}})
		}
		start := time.Now()
		x, err := WriteIndex(ctx, s, "synthetic", nil, ops)
		if err != nil {
			t.Fatal(err)
		}
		if err = SaveIndex(ctx, s, "synthetic/commit", x); err != nil {
			t.Fatal(err)
		}
		t.Logf("run=%d phase=build_persist ms=%.6f meta_get=%d file_get=%d metadata_put=%d content_get=%d entries=%d pages=%d ino_pages=%d", run, time.Since(start).Seconds()*1000, s.meta.Load(), s.files.Load(), s.puts.Load(), s.blocks.Load(), x.Root.EntryCount, len(x.Root.Pages), len(x.Root.InoPages))
		// A new reader process has no decoded root/pages. Preserve the actual disk
		// objects, reset only package decoded caches (no timing/latency simulation).
		rootCache = newWeightedLRU(rootCacheBytes, (*Index).heldBytes)
		pageCache = newWeightedLRU(pageCacheBytes, entriesBytes)
		inoPageCache = newWeightedLRU(inoPageCacheBytes, inoRowsBytes)
		for _, phase := range []string{"cold", "warm"} {
			s.meta.Store(0)
			s.files.Store(0)
			start = time.Now()
			idx, e := LoadIndexAt(ctx, s, "synthetic", "synthetic/commit", x.Sha)
			if e != nil {
				t.Fatal(e)
			}
			loadMS := time.Since(start).Seconds() * 1000
			begin := time.Now()
			calls := 0
			entries := 0
			for d := -1; d < 30; d++ {
				path := ""
				if d >= 0 {
					path = fmt.Sprintf("dir%02d", d)
				}
				es, e := idx.Children(ctx, path, "", 1000)
				if e != nil {
					t.Fatal(e)
				}
				calls++
				entries += len(es)
			}
			if entries != 632 {
				t.Fatalf("entries=%d", entries)
			}
			if s.blocks.Load() != 0 {
				t.Fatal("listing read content")
			}
			t.Logf("run=%d phase=%s total_ms=%.6f load_ms=%.6f list_ms=%.6f list_calls=%d meta_get=%d file_get=%d content_get=%d entries=%d", run, phase, time.Since(start).Seconds()*1000, loadMS, time.Since(begin).Seconds()*1000, calls, s.meta.Load(), s.files.Load(), s.blocks.Load(), entries)
		}
	}
}
