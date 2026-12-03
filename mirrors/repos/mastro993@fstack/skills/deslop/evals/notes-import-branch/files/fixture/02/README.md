# notes

A small CLI that moves notes in and out of the notes service.

    notes export FILE   write every note to FILE, one JSON object per line
    notes import FILE   upload every note in FILE (one JSON object per line: title, optional tags)

Run the tests with `ruby -Ilib test/run.rb`.
