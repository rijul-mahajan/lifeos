# Contributing to LifeOS

Thank you for helping. Bug reports, ideas, clearer wording and code are all welcome, and so are first-timers.

Please be kind and patient with each other. Comments that insult or harass someone will be removed.

## Report a bug or suggest an idea

[Open an issue](https://github.com/rijul-mahajan/lifeos/issues/new/choose) and pick a form. Issues are public, so leave out anything personal, and blur it in screenshots. Security problems go through [a private report](SECURITY.md) instead.

## Change something

For a typo or a small fix, go ahead and open a pull request. For anything bigger, open an issue first, so you don't spend an evening on something that doesn't fit.

1. Fork the repository and follow the [quick start](README.md#run-it-on-your-computer). You don't need Supabase for most changes.
2. Make a branch and your change.
3. Run the same checks GitHub will:

   ```bash
   npm run typecheck
   ```

   ```bash
   npm test
   ```

   ```bash
   npm run build
   ```

4. Look at it in dark and light, and at phone width.
5. Open a pull request that says what changed and why. For anything visible, add a picture.

## What fits

LifeOS tries to give people less to think about. A change fits when it solves a problem people really have, and works without being set up first. A new page or option has to earn its place.

## House rules

- [How LifeOS is built](docs/architecture.md) shows where things are. The rules live in `lib/` as plain functions, away from the screens.
- A change to a rule comes with a test in `tests/`.
- Use the pieces in `components/ui` and `components/shared.tsx` before making new ones. Tooltips use `Tip` or `IconButton`, never a `title` attribute.
- Write short, plain sentences. The help text is in `lib/help.ts`. If a feature changes, change its help too.
- Everything has to work with a keyboard and a screen reader.
- If you change what is stored, read [that section](docs/architecture.md#changing-what-is-stored) first. Old saves and backups must still load.
- Never commit keys, passwords or real personal data.

## Releases (for maintainers)

The live site updates whenever `main` does. A release is a named point for people who run their own copy.

- **When:** after something they'd notice or must act on. Not for every commit.
- **Number:** `1.0.1` for fixes, `1.1.0` for new features, `2.0.0` when people have to do something to keep their copy or their data working.
- **How:** set `version` in `package.json`, push, then on GitHub choose **Releases > Draft a new release** and make a tag such as `v1.1.0`.
- **What to write:** what's new in plain words, what was fixed, and an **Updating** part that names any file to run from `supabase/updates`.
