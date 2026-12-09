"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, CssBaseline, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import theme from "../../core/theme";
import { color, radius } from "../../core/tokens";
import {
  fetchAdminOverview,
  type AdminInvite,
  type AdminOverview,
  type AdminUser,
} from "../../lib/account";

// ── /admin ───────────────────────────────────────────────────────────────────
// The owner's page: every account and every invite link, read from the
// API Worker's owner-gated /admin/overview. Unlisted and noindexed; the
// Worker, not this page, decides who may see the data.

function fmtDate(sec: number): string {
  return new Date(sec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function planLabel(u: AdminUser): string {
  if (u.founders) return "Founder · lifetime Pro";
  return u.plan === "pro" ? "Pro" : "Free";
}

function inviteStatus(i: AdminInvite, nowSec: number): string {
  if (i.revoked) return "Revoked";
  if (i.uses >= i.maxUses) return "Claimed";
  if (i.expiresAt <= nowSec) return "Expired";
  return "Available";
}

function Row({ title, detail, right }: { title: string; detail: string; right: string }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "baseline",
        gap: 2,
        py: 1.25,
        borderBottom: `1px solid ${color.border}`,
        "&:last-child": { borderBottom: "none" },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: "0.9375rem", color: color.text, wordBreak: "break-all" }}>
          {title}
        </Typography>
        <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted }}>{detail}</Typography>
      </Box>
      <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: color.text, whiteSpace: "nowrap" }}>
        {right}
      </Typography>
    </Box>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        bgcolor: color.surface,
        border: `1px solid ${color.border}`,
        borderRadius: `${radius.xl}px`,
        p: { xs: 2.5, md: 3 },
        mb: 3,
      }}
    >
      <Typography component="h2" sx={{ fontSize: "1.0625rem", fontWeight: 700, color: color.text, mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

export default function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    let live = true;
    fetchAdminOverview().then((o) => {
      if (live) setOverview(o);
    });
    return () => {
      live = false;
    };
  }, []);

  const nowSec = Math.floor(Date.now() / 1000);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: color.bg, px: 2, py: { xs: 4, md: 6 } }}>
        <Box sx={{ width: "100%", maxWidth: 640, mx: "auto" }}>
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

          <Typography component="h1" sx={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em", color: color.text, mb: 3 }}>
            Users and invites
          </Typography>

          {overview === null && (
            <Typography sx={{ color: color.textMuted }}>Loading…</Typography>
          )}

          {overview?.status === "signed-out" && (
            <Section title="Sign in first">
              <Typography sx={{ color: color.text, lineHeight: 1.6, mb: 2 }}>
                This page belongs to the site owner's account. Sign in as the owner to see it.
              </Typography>
              <Button variant="contained" href="/?signin=open" sx={{ borderRadius: `${radius.md}px` }}>
                Sign in
              </Button>
            </Section>
          )}

          {overview?.status === "forbidden" && (
            <Section title="Owner only">
              <Typography sx={{ color: color.text, lineHeight: 1.6 }}>
                You're signed in, but this page is only for the site owner's account.
              </Typography>
            </Section>
          )}

          {overview?.status === "unavailable" && (
            <Section title="Couldn't load">
              <Typography sx={{ color: color.text, lineHeight: 1.6 }}>
                The account service didn't answer. Try again in a moment.
              </Typography>
            </Section>
          )}

          {overview?.status === "ok" && (
            <>
              <Section title={`Users · ${overview.users.length}`}>
                {overview.users.map((u) => (
                  <Row
                    key={u.email}
                    title={u.email}
                    detail={`Joined ${fmtDate(u.createdAt)}`}
                    right={planLabel(u)}
                  />
                ))}
              </Section>

              <Section title={`Invite links · ${overview.invites.length}`}>
                {overview.invites.length === 0 && (
                  <Typography sx={{ color: color.textMuted, fontSize: "0.875rem" }}>
                    No invite links yet.
                  </Typography>
                )}
                {overview.invites.map((i, idx) => (
                  <Row
                    key={`${i.createdAt}-${idx}`}
                    title={i.note || "Untitled invite"}
                    detail={`${i.uses} of ${i.maxUses} ${i.maxUses === 1 ? "use" : "uses"} · made ${fmtDate(i.createdAt)} · expires ${fmtDate(i.expiresAt)}`}
                    right={inviteStatus(i, nowSec)}
                  />
                ))}
              </Section>

              <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted, lineHeight: 1.6 }}>
                Need another invite link, or one revoked? Just ask in chat; links are created
                in the database, never minted from this page.
              </Typography>
            </>
          )}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
