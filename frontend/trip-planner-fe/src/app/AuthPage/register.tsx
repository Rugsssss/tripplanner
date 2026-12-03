import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login, register } from "@/api/auth.api";
import { ApiError } from "@/api/http";
import AuthLayout from "@/layouts/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export default function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register({ name, email, password });
      // Backend register does not create a session — log in immediately after.
      await login(email, password);
      navigate("/my-trips");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : undefined;
      const backendMessage = err instanceof Error ? err.message : undefined;

      if (backendMessage) {
        setError(backendMessage);
        return;
      }

      switch (status) {
        case 409:
          console.log(`REACHED status switch: ${status}`);
          setError(
            "An account with this email already exists. Please log in instead.",
          );
          break;

        case 429:
          setError(
            "Too many attempts. Please wait a few minutes and try again.",
          );
          break;

        default:
          setError("Unable to create your account. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Styled to match the login page (same layout, colours and controls).
  return (
    <AuthLayout>
      <div className="w-full max-w-md">
        {/* Mobile brand */}
        <div className="lg:hidden">
          <div className="mb-8 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-brand-yellow font-semibold text-brand-deep">
              TP
            </div>
            <span className="font-semibold text-brand-deep">TripPlanner</span>
          </div>
        </div>

        {/* Heading */}
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
          Get started
        </p>

        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-brand-deep sm:text-5xl">
          Create your
          <br />
          account.
        </h1>

        <p className="mt-4 text-base leading-7 text-brand-ink">
          Start planning group trips with a shared itinerary, calendar, map and
          costs.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-medium text-brand-deep" htmlFor="name">
              Name
            </label>

            <Input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              value={name}
              onValueChange={setName}
              required
              maxLength={100}
              className="h-12 rounded-xl border-brand-teal/25 bg-brand-white text-brand-deep"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-brand-deep" htmlFor="email">
              Email
            </label>

            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onValueChange={setEmail}
              required
              className="h-12 rounded-xl border-brand-teal/25 bg-brand-white text-brand-deep"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-brand-deep" htmlFor="password">
              Password
            </label>

            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onValueChange={setPassword}
              required
              minLength={8}
              maxLength={72}
              className="h-12 rounded-xl border-brand-teal/25 bg-brand-white text-brand-deep"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger"
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-brand-yellow font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            {loading ? "Creating account…" : "Create account"}
          </Button>

          <p className="text-center text-sm text-brand-ink">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-brand-teal underline underline-offset-4"
            >
              Log in
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
