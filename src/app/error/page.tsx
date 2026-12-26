import ErrorPage from "@/components/Error/Error";

export default function Page() {
  return (
    <ErrorPage
      errorMessage="Something went wrong"
      errorDetails="We couldn't complete your request. Please try again."
    />
  );
}
