import { ForgotForm } from "@/components/auth/forms";

export const metadata = { title: "Forgot password" };

export default async function Page({ searchParams }: PageProps<"/forgot">) {
  return <ForgotForm problem={String((await searchParams).problem ?? "")} />;
}
