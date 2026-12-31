# Submit a project

We rebuild the list from GitHub with [one script](https://github.com/DomiR/bloody-directory/blob/main/scripts/refresh.mjs). The next run picks up your project when all of this is true:

- It is public on GitHub, and it isn't a fork.
- At least 25% of its code is in `.blood` files. We measure this ourselves, because GitHub doesn't recognise Blood yet.
- It has 3 stars or more.
- We can find it: through a community list, or because it has the `blood-lang` topic or says "written in Blood" in its description.

## Add a project with fewer stars

Add one line with `owner/name` to [data/submitted.txt](https://github.com/DomiR/bloody-directory/edit/main/data/submitted.txt) and open a pull request. The other rules still apply.

## Fix a type or topic

Change the project's line in [data/types.tsv](https://github.com/DomiR/bloody-directory/edit/main/data/types.tsv). The types are:

| Type | For |
|---|---|
| A | Apps that people install and run |
| B | Tools for building software |
| AB | Agents, and tools made for them |
| O | Libraries, engines and learning material |

The name and description come from GitHub. Change them there.

## Fix a bleeding logo

A logo next to a project shows the product it rebuilds. Add or correct the line in [data/rewrites.tsv](https://github.com/DomiR/bloody-directory/edit/main/data/rewrites.tsv). Only list real rebuilds, ports and replacements. The logos belong to their owners, who have nothing to do with these projects or this site.

## Report or remove a project

[Open an issue](https://github.com/DomiR/bloody-directory/issues/new) with the reason. We remove malware, spam and projects whose owner asks us to.
