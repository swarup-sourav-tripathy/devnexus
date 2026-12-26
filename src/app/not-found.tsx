import ErrorPage from "@/components/Error/Error";

export default function NotFound() {
  return (
    <ErrorPage
      status="404"
      errorMessage="Page not found"
      errorDetails="The page you are looking for does not exist or may have been removed."
    />
  );
}
