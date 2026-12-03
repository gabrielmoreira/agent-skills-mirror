require "minitest/autorun"
require "stringio"
require "tmpdir"
require "notes/store"
require "notes/commands/import"

class ImportTest < Minitest::Test
  def run_import(contents, store: Notes::MemoryStore.new)
    Dir.mktmpdir do |dir|
      path = File.join(dir, "in.jsonl")
      File.write(path, contents)
      out = StringIO.new
      err = StringIO.new
      status = Notes::Commands::Import.run([path], store: store, out: out, err: err)
      [status, out.string, err.string, store]
    end
  end

  def test_uploads_each_note
    status, out, _, store = run_import(%({"title":" groceries ","tags":["home"]}\n\n{"title":"rent"}\n))
    assert_equal 0, status
    assert_equal "imported 2 notes\n", out
    assert_equal [{ "title" => "groceries", "tags" => ["home"] }, { "title" => "rent", "tags" => [] }], store.notes
  end

  def test_rides_out_a_dropped_connection
    status, _, _, store = run_import(%({"title":"a"}\n), store: Notes::MemoryStore.new(flaky: 2))
    assert_equal 0, status
    assert_equal 1, store.notes.size
  end

  def test_rejects_a_bad_line_with_its_number
    status, _, err, store = run_import(%({"title":"a"}\n{"title":"b","tags":["Not OK"]}\n))
    assert_equal 1, status
    assert_match(/line 2: tags/, err)
    assert_empty store.notes
  end

  def test_rejects_malformed_json
    status, _, err, = run_import(%({"title":\n))
    assert_equal 1, status
    assert_match(/line 1: not valid JSON/, err)
  end

  def test_reports_a_missing_file
    err = StringIO.new
    status = Notes::Commands::Import.run(["/no/such/file.jsonl"], store: Notes::MemoryStore.new, out: StringIO.new, err: err)
    assert_equal 1, status
    assert_match(/cannot read/, err.string)
  end
end
