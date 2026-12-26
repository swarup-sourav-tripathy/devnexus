import ForgetPwd from "@/components/(auth)/Forget_pwd";

interface ForgotPasswordPageProps {
  searchParams: Promise<{
    error?: string;
  }>;
}

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;

  return (
    <ForgetPwd
      invalidLink={params.error === "invalid-link"}
    />
  );
}
