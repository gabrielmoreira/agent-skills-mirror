require "minitest/autorun"
require "stringio"
require "tmpdir"
require "notes/store"
require "notes/commands/export"

class ExportTest < Minitest::Test
  def test_writes_one_line_per_note
    Dir.mktmpdir do |dir|
      path = File.join(dir, "out.jsonl")
      store = Notes::MemoryStore.new([{ "title" => "a", "tags" => [] }])
      status = Notes::Commands::Export.run([path], store: store, out: StringIO.new, err: StringIO.new)
      assert_equal 0, status
      assert_equal %({"title":"a","tags":[]}\n), File.read(path)
    end
  end

  def test_reports_an_unwritable_path
    err = StringIO.new
    status = Notes::Commands::Export.run(["/no/such/dir/out.jsonl"], store: Notes::MemoryStore.new, out: StringIO.new, err: err)
    assert_equal 1, status
    assert_match(/cannot write/, err.string)
  end
end
