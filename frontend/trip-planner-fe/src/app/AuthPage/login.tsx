import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { login } from "@/api/auth.api";
import { ApiError } from "@/api/http";
import AuthLayout from "@/layouts/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setLoading(true);

    try {
      await login(email, password);

      navigate("/home");
    } catch (err) {
      const backendMessage = err instanceof Error ? err.message : undefined;

      if (backendMessage) {
        setError(backendMessage);
        return;
      }

      const status = err instanceof ApiError ? err.status : undefined;

      switch (status) {
        case 401:
          setError("Incorrect email or password. Please try again.");
          break;

        case 429:
          setError(
            "Too many login attempts. Please wait a few minutes and try again.",
          );
          break;

        default:
          setError("Unable to log in. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md">
        {/* Mobile brand */}
        <div className="lg:hidden">
          <div className="mb-8 flex items-center gap-3">
            <div
              className="
                grid
                size-10
                place-items-center
                rounded-xl
                bg-brand-yellow
                font-semibold
                text-brand-deep
              "
            >
              TP
            </div>

            <span
              className="
                font-semibold
                text-brand-deep
              "
            >
              TripPlanner
            </span>
          </div>
        </div>

        {/* Heading */}
        <p
          className="
            text-sm
            font-semibold
            uppercase
            tracking-[0.16em]
            text-brand-teal
          "
        >
          Welcome back
        </p>

        <h1
          className="
            mt-3
            text-4xl
            font-semibold
            tracking-tight
            text-brand-deep
            sm:text-5xl
          "
        >
          Ready for your
          <br />
          next adventure?
        </h1>

        <p
          className="
            mt-4
            text-base
            leading-7
            text-brand-ink
          "
        >
          Log in to continue planning with your group.
        </p>

        {/* Form */}
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="email"
              className="
                mb-2
                block
                text-sm
                font-medium
                text-brand-deep
              "
            >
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
              className="
                h-12
                rounded-xl
                border-brand-teal/25
                bg-brand-white
                text-brand-deep
              "
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="
                mb-2
                block
                text-sm
                font-medium
                text-brand-deep
              "
            >
              Password
            </label>

            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onValueChange={setPassword}
              required
              className="
                h-12
                rounded-xl
                border-brand-teal/25
                bg-brand-white
                text-brand-deep
              "
            />
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="
                rounded-xl
                bg-brand-coral/10
                px-4
                py-3
                text-sm
                text-brand-danger
              "
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={loading}
            className="
              h-12
              w-full
              rounded-xl
              bg-brand-yellow
              font-semibold
              text-brand-deep
              hover:bg-brand-yellow/90
            "
          >
            {loading ? "Logging in…" : "Log in"}
          </Button>

          {/* Register link */}
          <p
            className="
              text-center
              text-sm
              text-brand-ink
            "
          >
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="
                font-semibold
                text-brand-teal
                underline
                underline-offset-4
              "
            >
              Create one
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
