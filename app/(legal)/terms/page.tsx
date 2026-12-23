import Link from "next/link";
import { Contact, Legal } from "@/components/legal";

export const metadata = { title: "Terms of Service", description: "The agreement between you and LifeOS." };

export default function Page() {
  return (
    <Legal title="Terms of Service" updated="23 December 2026">
      <p>These terms are the agreement between you and the person who runs LifeOS. By making an account or using LifeOS, you agree to them. If you don’t agree, please don’t use it.</p>

      <h2>What LifeOS is</h2>
      <p>A free personal planner for tasks, habits, notes, a journal and goals. The coins, points and rewards in it are for motivation only. They have no money value and can’t be exchanged for anything.</p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 13, and have a parent’s permission if the law where you live asks for it at your age.</li>
        <li>Use an email address that’s yours, and keep your password to yourself.</li>
        <li>You’re responsible for what happens in your account. If you think someone else has got in, change your password and write to the contact below.</li>
      </ul>

      <h2>What you write is yours</h2>
      <p>You keep all rights to your content. You allow LifeOS to store, copy and display it only as far as needed to run the service for you. The <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">Privacy Policy</Link> explains how it’s handled.</p>

      <h2>Please don’t</h2>
      <ul>
        <li>break the law, or store anything you have no right to store;</li>
        <li>try to get into other people’s accounts or information;</li>
        <li>disrupt or overload LifeOS, or get around its security.</li>
      </ul>

      <h2>No guarantees</h2>
      <p>LifeOS is provided as it is. It may have mistakes, be unavailable, or lose something, so export a backup from Settings now and then. Don’t rely on it alone for anything critical, such as medicine, legal deadlines or safety. It doesn’t give medical, legal or financial advice.</p>
      <p>As far as the law allows, there are no warranties, and the person who runs LifeOS isn’t liable for indirect losses or lost data that come from using it. Nothing here limits rights or liability that the law says can’t be limited.</p>

      <h2>Ending it</h2>
      <p>You can stop at any time and ask for your account to be deleted. An account that breaks these terms may be suspended or closed. If LifeOS itself is shut down, you’ll be given reasonable notice where possible, so you can export your information.</p>

      <h2>Changes and contact</h2>
      <p>LifeOS and these terms may change. The new version and its date will be here, and you’ll be told about important changes in the app or by email before they apply. For questions, write to <Contact />.</p>
    </Legal>
  );
}
