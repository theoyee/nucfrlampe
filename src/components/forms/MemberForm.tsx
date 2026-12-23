"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { field, outline, panel, primary } from "@/lib/styles";

export default function MemberForm({ verify = false }: { verify?: boolean }) {
  const [result, setResult] = useState("");
  const [show, setShow] = useState(false);

  return (
    <form
      data-reveal-card
      className={`${panel} grid gap-4`}
      onSubmit={(event) => {
        event.preventDefault();
        setShow(false);
        event.currentTarget.reset();
        setResult(
          verify
            ? "We couldn’t verify the membership number. The membership register is not connected to this preview."
            : "We couldn’t sign you in. Member accounts are not connected to this preview. No credentials were sent or saved.",
        );
      }}
    >
      <p
        id="preview-form-note"
        className="rounded-control bg-mist p-3 text-label text-forest"
      >
        <strong>Preview only.</strong> Use sample details, not your real
        membership number or password.
      </p>
      <label className="grid gap-2 text-label font-semibold">
        Membership number
        <input
          className={field}
          required
          autoComplete="off"
          aria-describedby="preview-form-note"
          placeholder="Enter a sample membership number"
        />
      </label>
      {!verify && (
        <div className="grid gap-2">
          <label
            htmlFor="preview-password"
            className="text-label font-semibold"
          >
            Password
          </label>
          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              id="preview-password"
              className={field}
              type={show ? "text" : "password"}
              required
              autoComplete="off"
              aria-describedby="preview-form-note"
              placeholder="Enter a sample password"
            />
            <button
              type="button"
              className={outline}
              aria-controls="preview-password"
              aria-pressed={show}
              onClick={() => setShow(!show)}
            >
              {show ? "Hide password" : "Show password"}
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className={primary}>
          <Icon name={verify ? "shield" : "lock"} size={17} />
          {verify ? "Check membership" : "Sign in"}
        </button>
        {!verify && (
          <button
            type="button"
            className={outline}
            onClick={() =>
              setResult(
                "Password reset is not available in this preview. Use the union’s approved support channel when it is published.",
              )
            }
          >
            Forgot password?
          </button>
        )}
      </div>
      {result && (
        <p
          role="status"
          className="rounded-control border border-rule p-3 text-label font-medium text-forest"
        >
          {result}
        </p>
      )}
    </form>
  );
}
