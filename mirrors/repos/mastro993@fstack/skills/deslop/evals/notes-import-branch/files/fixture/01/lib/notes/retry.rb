module Notes
  module Retry
    # The notes service drops connections during its nightly failover; three tries ride it out.
    def self.with_retries(attempts:, on: [IOError, Errno::ECONNRESET])
      tries = 0
      begin
        tries += 1
        yield
      rescue *on
        retry if tries < attempts
        raise
      end
    end
  end
end
