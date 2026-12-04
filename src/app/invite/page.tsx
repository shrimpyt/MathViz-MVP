"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, CssBaseline, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import theme from "../../core/theme";
import { color, radius } from "../../core/tokens";
import {
  checkInvite,
  clearInviteToken,
  fetchAccount,
  redeemInvite,
  stashInviteToken,
} from "../../lib/account";

// ── /invite?t=<token> ────────────────────────────────────────────────────────
// The landing page for invite links. A valid invite grants Founder Pro to
// the account that claims it: if the visitor is already signed in, the
// claim happens right here; if not, the token is stashed in this browser
// and the worksheet tool claims it the moment they sign in.

type Phase =
  | { kind: "checking" }
  | { kind: "ready" }
  | { kind: "claimed" }
  | { kind: "failed"; title: string; body: string; signInButton?: boolean };

const FAILED_COPY: Record<string, { title: string; body: string }> = {
  not_found: {
    title: "This invite link doesn't look right",
    body: "The link may have been copied incompletely. Ask whoever sent it to send it again.",
  },
  revoked: {
    title: "This invite is no longer active",
    body: "Ask whoever sent it for a fresh link.",
  },
  expired: {
    title: "This invite has expired",
    body: "Invite links don't last forever. Ask whoever sent it for a fresh one.",
  },
  used_up: {
    title: "This invite has already been claimed",
    body: "Each invite link works once. If you already signed in with it, you're all set. Otherwise, ask whoever sent it for a new link.",
  },
  unavailable: {
    title: "We couldn't check this invite",
    body: "Something on our side hiccuped. Your invite is saved in this browser, so sign in and it will be applied if it's still good.",
  },
};

function failed(reason: string): Phase {
  const copy = FAILED_COPY[reason] ?? FAILED_COPY.not_found;
  return {
    kind: "failed",
    title: copy.title,
    body: copy.body,
    signInButton: reason === "unavailable",
  };
}

export default function InvitePage() {
  const [phase, setPhase] = useState<Phase>({ kind: "checking" });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    let live = true;
    (async () => {
      const token = new URLSearchParams(window.location.search).get("t") ?? "";
      if (!/^[a-f0-9]{64}$/.test(token)) {
        if (live) setPhase(failed("not_found"));
        return;
      }
      stashInviteToken(token);
      const check = await checkInvite(token);
      if (!live) return;
      if (check !== "valid") {
        setPhase(failed(check));
        return;
      }
      const account = await fetchAccount();
      if (!live) return;
      if (!account) {
        setPhase({ kind: "ready" });
        return;
      }
      const claim = await redeemInvite(token);
      if (!live) return;
      if (claim.ok) {
        clearInviteToken();
        setPhase({ kind: "claimed" });
      } else {
        setPhase(failed(claim.reason === "not_signed_in" ? "unavailable" : claim.reason));
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: color.bg,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          px: 2,
          py: { xs: 4, md: 8 },
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 520 }}>
          <Typography
            component="a"
            href="/"
            sx={{ display: "inline-block", color: "inherit", textDecoration: "none", mb: 4 }}
          >
            <Box component="span" sx={{ fontWeight: 800, letterSpacing: "-0.02em", fontSize: "1.125rem" }}>
              Euclid Engine
            </Box>{" "}
            <Box component="span" sx={{ color: color.textMuted, fontSize: "0.875rem" }}>
              Math worksheets that show their work
            </Box>
          </Typography>

          <Box
            sx={{
              bgcolor: color.surface,
              border: `1px solid ${color.border}`,
              borderRadius: `${radius.xl}px`,
              p: { xs: 3, md: 4 },
            }}
          >
            {phase.kind === "checking" && (
              <Typography sx={{ color: color.textMuted }}>Checking your invite…</Typography>
            )}

            {phase.kind === "ready" && (
              <>
                <Typography component="h1" sx={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em", mb: 1.5 }}>
                  You've been invited to Euclid Engine
                </Typography>
                <Typography sx={{ color: color.text, lineHeight: 1.6, mb: 1.5 }}>
                  This invite gives your account Founder Pro, free for as long as Euclid Engine
                  runs: unlimited worksheets, and answer keys that show their work, step by step.
                </Typography>
                <Typography sx={{ color: color.textMuted, lineHeight: 1.6, mb: 3 }}>
                  Sign in with the email you want your account on. Your invite is saved in this
                  browser and applies as soon as you sign in.
                </Typography>
                <Button variant="contained" href="/?signin=open" sx={{ borderRadius: `${radius.md}px` }}>
                  Sign in to claim your invite
                </Button>
              </>
            )}

            {phase.kind === "claimed" && (
              <>
                <Typography component="h1" sx={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em", mb: 1.5 }}>
                  You're in
                </Typography>
                <Typography sx={{ color: color.text, lineHeight: 1.6, mb: 3 }}>
                  Your account now has Founder Pro: unlimited worksheets and answer keys with
                  worked solutions.
                </Typography>
                <Button variant="contained" href="/" sx={{ borderRadius: `${radius.md}px` }}>
                  Start making worksheets
                </Button>
              </>
            )}

            {phase.kind === "failed" && (
              <>
                <Typography component="h1" sx={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em", mb: 1.5 }}>
                  {phase.title}
                </Typography>
                <Typography sx={{ color: color.text, lineHeight: 1.6, mb: 3 }}>
                  {phase.body}
                </Typography>
                {phase.signInButton ? (
                  <Button variant="contained" href="/?signin=open" sx={{ borderRadius: `${radius.md}px` }}>
                    Continue to sign in
                  </Button>
                ) : (
                  <Button variant="outlined" href="/" sx={{ borderRadius: `${radius.md}px` }}>
                    Go to Euclid Engine
                  </Button>
                )}
              </>
            )}
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
