"use client";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Eye,
  EyeOff,
  LogIn,
  Play,
  ShoppingBag,
} from "lucide-react";
import Brand from "@/components/ui/Brand";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { demo, request, sectors, Role } from "@/model";
import "./login.css";

export default function Login() {
  const [role, setRole] = useState<Role>(),
    [en, setEn] = useState(false),
    [languageChosen, setLanguageChosen] = useState(false),
    [register, setRegister] = useState(false),
    [showPassword, setShowPassword] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sector, setSector] = useState<string>();
  const t = (a: string, b: string) => (en ? b : a);
  function choose(side: Role) {
    setRole(side);
    if (!languageChosen) setEn(side === "buyer");
    setError("");
  }
  function pickLang(next: boolean) {
    setEn(next);
    setLanguageChosen(true);
  }
  function restart() {
    setRole(undefined);
    setRegister(false);
    setShowPassword(false);
    setError("");
  }
  async function startDemo(side: Role) {
    setBusy(true);
    setError("");
    try {
      await demo(side, sector);
    } finally {
      setBusy(false);
    }
  }
  function path(side: Role) {
    if (side === "buyer") return "/buyer/brief";
    if (sector) return "/dashboard/kesiapan?sector=" + sector;
    const params = new URLSearchParams(location.search);
    return params.get("tab") === "penawaran"
      ? "/dashboard/penawaran"
      : params.has("role")
        ? "/dashboard/kesiapan"
        : "/dashboard";
  }
  useEffect(() => {
    const query = new URLSearchParams(location.search),
      r = query.get("role");
    if (r === "buyer" || r === "umkm") setRole(r);
    const lang = query.get("lang");
    setLanguageChosen(lang === "en" || lang === "id");
    setEn(lang === "en" || (lang !== "id" && r === "buyer"));
    setSector(sectors.find((s) => s.id === query.get("sector"))?.id);
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);
  return (
    <main className="login">
      <div className="loginbox">
        <div className="between">
          <Brand showName />
          <div className="login-utils">
            <div
              className="authLang"
              data-en={en}
              role="group"
              aria-label={t("Bahasa", "Language")}
            >
              <button
                aria-pressed={!en}
                aria-label="Indonesia"
                onClick={() => pickLang(false)}
              >
                ID
              </button>
              <button
                aria-pressed={en}
                aria-label="English"
                onClick={() => pickLang(true)}
              >
                EN
              </button>
            </div>
            <ThemeToggle />
          </div>
        </div>
        <header className="authHeading">
          <h1 id="login-title">
            {!role
              ? t("Masuk sebagai", "Choose your role")
              : register
                ? t("Buat akun", "Create account")
                : t("Masuk", "Sign in")}
          </h1>
          {!role ? (
            <p>{t("Pilih peran untuk melanjutkan.", "Choose your role to continue.")}</p>
          ) : (
            <div className="authRoleLine">
              <span>
                {role === "buyer"
                  ? t("Pembeli / Importir", "Buyer / Importer")
                  : t("UMKM / Eksportir", "Supplier / Exporter")}
              </span>
              <button disabled={busy} onClick={restart}>
                <ArrowLeft aria-hidden="true" />
                <span className="authLabel">{t("Kembali", "Back")}</span>
              </button>
            </div>
          )}
        </header>
        {!role ? (
          <>
            <div className="authRoles">
              <div className="authRole">
                <button className="btn full" onClick={() => choose("umkm")}>
                  <span>
                    <Box aria-hidden="true" />
                    {t("UMKM / Eksportir", "Supplier / Exporter")}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </button>
                <button
                  className="authDemo"
                  disabled={busy}
                  aria-label={t(
                    "Masuk dengan akun demo UMKM",
                    "Enter the supplier demo account",
                  )}
                  onClick={() => startDemo("umkm")}
                >
                  <Play aria-hidden="true" />
                  {t("Demo UMKM", "Try supplier demo")}
                </button>
              </div>
              <div className="authRole">
                <button
                  className="btn dark full"
                  onClick={() => choose("buyer")}
                >
                  <span>
                    <ShoppingBag aria-hidden="true" />
                    {t("Pembeli / Importir", "Buyer / Importer")}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </button>
                <button
                  className="authDemo"
                  disabled={busy}
                  aria-label={t(
                    "Masuk dengan akun demo pembeli",
                    "Enter the buyer demo account",
                  )}
                  onClick={() => startDemo("buyer")}
                >
                  <Play aria-hidden="true" />
                  {t("Demo pembeli", "Try buyer demo")}
                </button>
              </div>
            </div>
            <nav className="authHome">
              <a href="/">
                <ArrowLeft aria-hidden="true" />
                <span className="authLabel">
                  {t("Kembali ke Beranda", "Back to home")}
                </span>
              </a>
            </nav>
          </>
        ) : (
          <>
            <form
              aria-labelledby="login-title"
              onSubmit={async (e) => {
                e.preventDefault();
                const values = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                setBusy(true);
                setError("");
                try {
                  await request({
                    ...values,
                    action: register ? "register" : "login",
                    role,
                  });
                  location.assign(path(role));
                } catch (e) {
                  setError((e as Error).message);
                  setBusy(false);
                }
              }}
            >
              {register && (
                <label>
                  {t("Nama usaha", "Company name")}
                  <input
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="organization"
                  />
                </label>
              )}
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={t("nama@perusahaan.com", "name@company.com")}
                />
              </label>
              <div>
                <label htmlFor="login-password">
                  {t("Kata sandi", "Password")}
                </label>
                <div className="authPassword">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    aria-describedby={register ? "password-hint" : undefined}
                    autoComplete={register ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? t("Sembunyikan kata sandi", "Hide password")
                        : t("Tampilkan kata sandi", "Show password")
                    }
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </button>
                </div>
                {register && (
                  <small className="authHint" id="password-hint">
                    {t("Minimal 8 karakter.", "At least 8 characters.")}
                  </small>
                )}
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="authSubmit" disabled={busy}>
                <LogIn aria-hidden="true" />
                {busy
                  ? t("Memproses…", "Please wait…")
                  : register
                    ? t("Daftar", "Register")
                    : t("Masuk", "Sign in")}
              </button>
            </form>
            <button
              className="authDemo"
              disabled={busy}
              aria-label={
                role === "umkm"
                  ? t(
                      "Masuk dengan akun demo UMKM",
                      "Enter the supplier demo account",
                    )
                  : t(
                      "Masuk dengan akun demo pembeli",
                      "Enter the buyer demo account",
                    )
              }
              onClick={() => startDemo(role)}
            >
              <Play aria-hidden="true" />
              {role === "umkm"
                ? t("Demo UMKM", "Try supplier demo")
                : t("Coba demo pembeli", "Try buyer demo")}
            </button>
            <div className="authSwitch">
              {register
                ? t("Sudah punya akun?", "Already have an account?")
                : t("Belum punya akun?", "New to Exportara?")}
              <button
                disabled={busy}
                onClick={() => {
                  setRegister(!register);
                  setShowPassword(false);
                  setError("");
                }}
              >
                {register ? t("Masuk", "Sign in") : t("Daftar akun", "Create account")}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
