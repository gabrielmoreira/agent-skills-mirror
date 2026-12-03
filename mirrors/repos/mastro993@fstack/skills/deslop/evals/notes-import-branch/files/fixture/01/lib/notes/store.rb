module Notes
  class MemoryStore
    attr_reader :notes

    def initialize(notes = [], flaky: 0)
      @notes = notes
      @flaky = flaky
    end

    def all
      @notes.dup
    end

    def upload(note)
      if @flaky.positive?
        @flaky -= 1
        raise IOError, "connection dropped"
      end
      @notes << note
    end
  end
end
