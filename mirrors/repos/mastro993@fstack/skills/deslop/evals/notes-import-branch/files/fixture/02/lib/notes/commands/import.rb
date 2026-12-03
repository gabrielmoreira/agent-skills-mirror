require "json"
require "notes/retry"

module Notes
  module Commands
    module Import
      MAX_TITLE = 120

      class InvalidLine < StandardError; end

      def self.run(argv, store:, out:, err:)
        path = argv.fetch(0) do
          err.puts "usage: notes import FILE"
          return 2
        end
        started_at = Time.now
        lines = File.readlines(path, chomp: true)
        notes = lines.each_with_index.reject { |line, _| line.strip.empty? }.map { |line, i| parse_line(line, i + 1) }
        puts "DEBUG: importing #{notes.size} notes"
        notes.each do |note|
          Retry.with_retries(attempts: 3) { store.upload(note) }
        end
        out.puts "imported #{notes.size} notes"
        0
      rescue Errno::ENOENT, Errno::EACCES => e
        err.puts "cannot read #{path}: #{e.message}"
        1
      rescue InvalidLine => e
        err.puts e.message
        1
      end

      def self.parse_line(line, number)
        data = JSON.parse(line)
        raise InvalidLine, "line #{number}: expected a JSON object" unless data.is_a?(Hash)

        title = data["title"]
        unless title.is_a?(String) && !title.strip.empty? && title.length <= MAX_TITLE
          raise InvalidLine, "line #{number}: title must be 1-#{MAX_TITLE} characters"
        end
        tags = data.fetch("tags", [])
        unless tags.is_a?(Array) && tags.all? { |tag| tag.is_a?(String) && tag.match?(/\A[a-z0-9-]+\z/) }
          raise InvalidLine, "line #{number}: tags must be lowercase words"
        end
        { "title" => title.strip, "tags" => tags }
      rescue JSON::ParserError
        raise InvalidLine, "line #{number}: not valid JSON"
      end
    end
  end
end
