# Limit what the code can reach

Blood code can't quietly open a file or a socket. A function lists the services it uses after `needs`, and a package lists the ones it may have in `caps`.

## Set caps in every package

A package without `caps` has no limit, so write the line even in your own code:

```text
Package {
    name: "report"
    entry: "report.main"
    toolchain: "0.0.28"
    caps: [.Fs, .Stdio]
    test_caps: []
}
```

This program can read files and print. Suppose an agent now adds a call to `curl`:

```text
rejected service_wiring: cannot provide `std.sys.SystemProcess`:
package does not declare capability `.Process`
```

The build stops until someone edits `package.blood`. That edit is one line, and it is easy to spot in a review.

The capabilities are `.Fs`, `.Net`, `.Process`, `.Env`, `.Stdio`, `.Tty`, `.Clock`, `.Random`, `.Db` and `.Scheduler`. Use `[]` for none.

## Keep the logic in a package with no caps

Split a program into a core with `caps: []` and a thin shell that does the reading and writing. The core can't touch the machine, so an agent can rewrite all of it and the worst result is a wrong answer. [The source of this site](https://github.com/DomiR/bloody-directory) is split that way: `catalog` has no capabilities, and `site` has files and output.

## Know where caps stop

- A caller can still pass a service in. A function in a `caps: []` package may say `needs { std.sys.Fs }` and use the files its caller provides. Read the `needs` lines too.
- `ffi` and `allow_ffi: true` run native code with every privilege your program has. No capability limits that code.
