# Security

LifeOS holds personal things, so reports are taken seriously.

## Report a problem

Please don't open a public issue. [Report it privately on GitHub](https://github.com/rijul-mahajan/lifeos/security/advisories/new) instead. Say what you found, how to repeat it and what someone could do with it. Only use accounts and data that are yours.

LifeOS is looked after by one person in their spare time, so there's no guaranteed reply time and no bounty.

## Which versions get fixes

The newest version, which is also what runs at [lifeos-zen.vercel.app](https://lifeos-zen.vercel.app). If you run your own copy, keep it up to date.

## How data is protected

- Row-level security in the database lets each person reach only their own rows (`supabase/schema.sql`).
- The two Supabase values in the site are meant to be public. The secret key isn't used anywhere.
- The site may only send data to itself and its own Supabase project (`next.config.ts`).
- Data isn't end-to-end encrypted. Whoever runs a copy can read its database.
