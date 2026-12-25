import { Contact, Legal } from "@/components/legal";

export const metadata = { title: "Privacy Policy", description: "What LifeOS keeps about you, why, and how to have it deleted." };

export default function Page() {
  return (
    <Legal title="Privacy Policy" updated="25 December 2026">
      <p>LifeOS is a personal planner. It keeps what you write so it can show it back to you, and uses it for nothing else. There are no ads and no analytics, and your information is never sold.</p>

      <h2>What LifeOS keeps</h2>
      <ul>
        <li><strong>Your account.</strong> Your email address and, if you choose one, a password. The password is stored only in scrambled (hashed) form, so nobody can read it.</li>
        <li><strong>From Google, if you use it to sign in.</strong> Your name, email address, profile picture address and Google account ID. LifeOS doesn’t ask for your Gmail, calendar, contacts or files, and can’t see them.</li>
        <li><strong>What you add.</strong> Tasks, habits, notes, reminders, courses, applications, goals, rewards, focus sessions, settings, and journal entries. The journal can include your mood, energy, sleep and meals. If you use them, also spending, income, bills, budgets, savings and debts, exercise and weight, shopping lists, renewal dates, and the people you want to keep in touch with, including birthdays and notes about them and your conversations. All of it is optional, and some of it can be sensitive, so write only what you’re comfortable storing online. Please don’t store card, account or document numbers.</li>
        <li><strong>Technical records.</strong> The companies that run the servers record details such as IP address, browser and time of visit, to keep the service working and secure.</li>
      </ul>

      <h2>What it’s used for</h2>
      <p>To sign you in, save and show your information, keep your devices in step, send emails you need (confirming your address or choosing a new password), and keep LifeOS secure. Information from Google is used only to create your account and sign you in. It isn’t used for advertising or to train AI.</p>

      <h2>Who can see it</h2>
      <p>Other people using LifeOS can’t see your information. The person who runs LifeOS can technically reach the database, and will look at someone’s content only to fix a problem they’ve asked about, to protect the service, or if the law requires it. Your content isn’t end-to-end encrypted.</p>
      <p>These companies handle it on LifeOS’s behalf:</p>
      <ul>
        <li><strong>Supabase</strong> stores accounts and content.</li>
        <li><strong>Vercel</strong> delivers the website.</li>
        <li><strong>Google</strong> signs you in, only if you choose it.</li>
      </ul>
      <p className="mt-3">Their servers may be in a different country from you. Information is shared with nobody else, unless the law requires it.</p>

      <h2>Cookies and your browser</h2>
      <p>LifeOS uses only the cookies it needs: they keep you signed in and remember whether the sidebar is open. Your browser also keeps a copy of your information, so LifeOS opens quickly and nothing is lost offline, along with choices such as theme and sound. Logging out removes the cookies that keep you signed in and that copy. On a shared computer, log out when you’re done.</p>

      <h2>How long it’s kept</h2>
      <p>For as long as you have an account. You can delete single items at any time. When your account is deleted, everything in it is deleted from the database too. Copies in backups and server records may last a little longer before they expire.</p>

      <h2>Your choices</h2>
      <ul>
        <li><strong>See and change it:</strong> it’s all in the app.</li>
        <li><strong>Take a copy:</strong> Settings, then Export backup.</li>
        <li><strong>Erase your content:</strong> Settings, then Start fresh.</li>
        <li><strong>Delete your account:</strong> write from the address you signed up with, using the contact below. It will be deleted within 30 days.</li>
        <li><strong>Disconnect Google:</strong> remove LifeOS in your Google account’s settings.</li>
      </ul>
      <p className="mt-3">Depending on where you live, the law may give you more rights, such as complaining to your data protection authority.</p>

      <h2>Children</h2>
      <p>LifeOS isn’t meant for children under 13. If the law where you live asks for a parent’s permission at your age, get it before you sign up.</p>

      <h2>Changes and contact</h2>
      <p>If this policy changes, the new version and its date will be here. If the change is important, you’ll be told in the app or by email before it applies. For questions or requests, write to <Contact />.</p>
    </Legal>
  );
}
