import { EnterForm } from "@/components/auth/forms";
import { safeNext } from "@/lib/config";

export const metadata = { title: "Log in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { next, problem } = await searchParams;
  return <EnterForm key="login" mode="login" next={safeNext(next)} problem={String(problem ?? "")} />;
}
