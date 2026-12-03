require "json"
require "notes/retry"

module Notes
  module Commands
    module Export
      def self.run(argv, store:, out:, err:)
        path = argv.fetch(0) do
          err.puts "usage: notes export FILE"
          return 2
        end
        notes = Retry.with_retries(attempts: 3) { store.all }
        File.write(path, notes.map { |note| JSON.generate(note) }.join("\n") + "\n")
        out.puts "exported #{notes.size} notes"
        0
      rescue Errno::ENOENT, Errno::EACCES => e
        err.puts "cannot write #{path}: #{e.message}"
        1
      end
    end
  end
end
