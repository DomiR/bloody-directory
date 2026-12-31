# Test without touching the machine

A test should not depend on the disk, the clock or the network. In Blood you swap those services out inside the test, and the code under test stays the same.

## Replace the file system

```text
fn page_size() -> u64 needs { std.sys.Fs } {
    let text = std.sys.Fs.read_text("page_size.txt") ?? ""
    std.num.parse_u64(text.trim()) ?? 25
}

test "read the page size from a file" {
    provide { std.sys.MemFs } {
        std.sys.write_text("page_size.txt", "50\n")?
        assert page_size() == 50
    }
}
```

`MemFs` lives in memory and is new for every `provide` block. There are test versions of the clock, the environment, the output streams and the task scheduler as well. Set `test_caps: []` in `package.blood` and the tests can't use the real ones at all.

## Ask for a rule, not an example

Agents like to write tests that repeat the code. A property test is harder to fake, because it states what must hold for any input:

```text
test "all rows fit on the pages" (seed: u64, mut random: std.Tape) {
    let rows = random.pick(1000)
    assert page_count(rows, 25) * 25 >= rows
}
```

We broke `page_count` on purpose, by rounding down. Blood found a failure at 535 rows, cut it down to 1 row, and printed a command that repeats it:

```text
fail cases=1 seed=0: ensures_violation
rerun: blood test --replay 'bt1_31_guard.all rows fit on the pages_0_1' --engine vm
```

Ask the agent to run that command before and after its fix. The same input then proves the bug was there and is gone.

## Check that the test can fail

Have the agent break the code, watch the test fail, and put the code back. A test that has never failed tells you nothing.
