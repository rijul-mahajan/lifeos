# Run your own LifeOS

You only need this if you want your own copy with accounts and syncing. To try LifeOS on your computer, the [quick start](../README.md#getting-started) is enough.

You need a [Supabase](https://supabase.com) project for accounts and data, and somewhere to host the site. These steps use [Vercel](https://vercel.com). Google sign-in and an email service are optional, but people need at least one of them to sign up.

Do these in order. Steps 1 to 3 are enough to try accounts on your own computer.

## 1. Supabase

1. Make a project at supabase.com. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press Run. Once only.
2. Copy the project URL and the **publishable** key into `.env.local` (copy `.env.example` to make it). The secret key isn't used anywhere. Never put it in this project.
3. In **Authentication > URL Configuration**, add `http://localhost:3000/auth/callback**` to the redirect URLs. When you have a domain, set the Site URL to `https://YOUR-DOMAIN` and add `https://YOUR-DOMAIN/auth/callback**`.
4. In **Authentication > Sign In / Providers > Email**, set the shortest password to 8 characters. Keep **Confirm email** on: without it, someone could make an account with another person's address before they do.

## 2. Google

1. In Google Cloud Console, set up the OAuth consent screen, then create an OAuth client of type **Web application**.
2. Authorised JavaScript origins: `http://localhost:3000` and `https://YOUR-DOMAIN`.
3. Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. This is Supabase's address, not yours.
4. Paste the client ID and secret into Supabase under **Authentication > Sign In / Providers > Google**. The secret goes nowhere else.
5. On the Branding page, the privacy policy is `https://YOUR-DOMAIN/privacy` and the terms are `https://YOUR-DOMAIN/terms`. Read both first, and keep them true when the app changes. Set `NEXT_PUBLIC_CONTACT_EMAIL` to show a contact address in them.
6. Publish the consent screen, or only the test users you list can sign in.

## 3. Email

Supabase's built-in email only reaches members of your Supabase team, about two messages an hour. That's fine for trying it out. Before anyone else signs up with an email address, connect an email service in **Authentication > Emails > SMTP Settings**. Until then other people can use Google.

Links in emails open in the browser that asked for them. Once you have an email service you can make them work in any browser: in the email templates, change the link in "Confirm sign up" to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email`, and the one in "Reset password" to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`.

## 4. Vercel

1. Fork this repository on GitHub. You can delete `public/google5ad52773e2129520.html` from your fork; it only proves who owns the original site.
2. In Vercel, import your fork. Before the first deploy, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` under Environment Variables. They are built into the app, so redeploy after changing them.
3. Put the domain you get into Supabase (step 1.3) and Google (step 2.2).

## 5. Check it on the real domain

Sign up with an email, sign in with Google, reload a dashboard page, open `/dashboard` in a private window (it should ask you to log in), change something and look at it on a second device, log out.

## Settings

| Variable | Needed for | What it is |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Accounts | Your Supabase project's address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Accounts | Its publishable key. Safe to show in a browser |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional | A contact address shown in the privacy policy and terms |

## Updating

Pull the newest version. If `supabase/updates` has files you haven't run yet, run them in the SQL Editor in number order **before** deploying. A new project doesn't need them, because `schema.sql` always includes them.

## Looking after people's data

- Whoever runs a copy can read what is in its database. Tell the people you invite.
- To delete someone's account, delete the person in Supabase under **Authentication > Users**. Their data goes with them.
- The privacy policy and terms in `app/(legal)` describe the original site. Read them and change what isn't true for yours.
