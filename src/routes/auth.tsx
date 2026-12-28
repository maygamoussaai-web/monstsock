import { createFileRoute, Outlet } from "@tanstack/react-router";

// /auth est le parent de /auth/setup : il doit laisser son enfant se rendre.
export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthLayout,
});

function AuthLayout() {
  return <Outlet />;
}
