import { EnterForm } from "@/components/auth/forms";
import { safeNext } from "@/lib/config";

export const metadata = { title: "Create your account" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const { next, problem } = await searchParams;
  return <EnterForm key="signup" mode="signup" next={safeNext(next)} problem={String(problem ?? "")} />;
}
