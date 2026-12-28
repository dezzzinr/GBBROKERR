"use client";
import DdcmMark from "@/components/ddcm-mark";

import { LocalizedText, useLanguage } from "@/components/i18n-provider";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, X } from "lucide-react";
import AuthShowcase from "@/components/auth-showcase";
import { COUNTRIES } from "@/lib/countries";
import { GENDERS } from "@/lib/profile";
type Props = {
  onClose: () => void;
  onSwitchToLogin: () => void;
  onRegistered: () => void | Promise<void>;
  standalone?: boolean;
};

export default function RegisterModal({ onClose, onSwitchToLogin, onRegistered, standalone = false }: Props) {
  const { t: translateUI } = useLanguage();
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [profileSetup, setProfileSetup] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [username, setUsername] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [city, setCity] = useState("");

  // Picked up silently from a ?ref=CODE link (e.g. shared from a friend's
  // Profile page) so the referral bonus still works without needing a
  // visible field on this simplified form.
  const [referralCode, setReferralCode] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get("ref");
      if (ref && ref.trim()) setReferralCode(ref.trim());
    } catch {
      // ignore - referral capture is a nice-to-have, never block the form
    }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedCountry = COUNTRIES.find((c) => c.code === country) ?? null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || name.trim().length < 2) return setError(t("Enter your full name."));
    if (!email.trim()) return setError(t("Enter your email address."));
    if (!phone.trim()) return setError(t("Enter your phone number."));
    if (!country) return setError(t("Select your country."));
    if (password.length < 8) return setError(t("Password must be at least 8 characters."));
    if (password !== confirmPassword) return setError(t("Password and confirm password do not match."));
    if (!termsAccepted) return setError(t("You must agree to the Terms & Conditions."));
    if (!privacyAccepted) return setError(t("You must agree to the Privacy Policy."));

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country,
          password,
          confirmPassword,
          referralCode: referralCode.trim() || undefined,
          termsAccepted,
          privacyAccepted,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || t("Registration failed."));
      if (result.verificationEmailSent === false) sessionStorage.setItem("verification-email-warning", "If resend continues to fail, contact support for help.");
      setProfileSetup(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  const finishProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() && !dateOfBirth && !gender && !city.trim()) {
      await onRegistered();
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateProfile", ...(username.trim() ? { username: username.trim() } : {}), ...(dateOfBirth ? { dateOfBirth } : {}), ...(gender ? { gender } : {}), ...(city.trim() ? { city: city.trim() } : {}) }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || t("Could not save your profile."));
      await onRegistered();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not save your profile."));
    } finally {
      setSubmitting(false);
    }
  };

  if (profileSetup) return (
    <div className={standalone ? "ddcm-auth-page" : "modal-overlay"}>
      <div className={standalone ? "ddcm-auth-shell ddcm-signup-shell" : "register-modal-shell"}>
        {standalone && <AuthShowcase mode="sign-up"/>}
        <div className={standalone ? "register-modal ddcm-register" : "register-modal"}>
          {!standalone && <button className="modal-close" onClick={onClose} aria-label={translateUI("Close")}><X size={20} /></button>}
          {standalone ? <div className="ddcm-auth-mobile-brand">DDCM <span>DENARY DRILL CAPITAL MARKETS</span></div> : <div className="modal-brand"><div className="brand-icon"><DdcmMark size={22}/></div><span className="ddcm-wordmark">DDCM</span></div>}
          {standalone && <span className="ddcm-auth-kicker">OPTIONAL PROFILE SETUP</span>}
          <h2>Finish setting up your profile</h2>
          <p>Add a few details to personalize your account. You can skip this and update them from your Profile page anytime.</p>
          <form onSubmit={finishProfile}>
            <div className="form-section"><div className="form-grid">
              <div className="form-field"><label className="input-label">Username</label><input className="text-input" placeholder="Choose a username" value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={24}/></div>
              <div className="form-field"><label className="input-label">Date of birth</label><input className="text-input" type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)}/></div>
              <div className="form-field"><label className="input-label">Gender</label><div className="select-wrap"><select value={gender} onChange={e => setGender(e.target.value)}><option value="">Prefer not to add</option>{GENDERS.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</select></div></div>
              <div className="form-field"><label className="input-label">City</label><input className="text-input" placeholder="Your city" value={city} onChange={e => setCity(e.target.value)}/></div>
            </div></div>
            {error && <p className="form-error-text">{error}</p>}
            <button className="primary-btn full-btn" disabled={submitting}>{submitting ? "Saving profile..." : "Save and continue"}<ArrowRight size={17}/></button>
            <button type="button" className="outline-btn full-btn" disabled={submitting} style={{ marginTop: 10 }} onClick={() => { void onRegistered(); }}>Skip for now</button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className={standalone ? "ddcm-auth-page" : "modal-overlay"} onMouseDown={(e) => { if (!standalone && e.target === e.currentTarget) onClose(); }}>
      <div className={standalone ? "ddcm-auth-shell ddcm-signup-shell" : "register-modal-shell"}>
      {standalone && <AuthShowcase mode="sign-up"/>}
      <div className={standalone ? "register-modal ddcm-register" : "register-modal"}>
        {!standalone && <button className="modal-close" onClick={onClose} aria-label={translateUI("Close")}><X size={20} /></button>}
        {standalone ? <div className="ddcm-auth-mobile-brand">DDCM <span>DENARY DRILL CAPITAL MARKETS</span></div> : <div className="modal-brand"><div className="brand-icon"><DdcmMark size={22}/></div><span className="ddcm-wordmark">DDCM</span></div>}
        {standalone && <Link href="/" className="ddcm-back-home"><ArrowLeft size={15}/> Back to homepage</Link>}
        {standalone && <span className="ddcm-auth-kicker">YOUR ACCOUNT</span>}
        <h2>{standalone ? "Create your account" : t("Join Denary Drill Capital Markets")}</h2>
        <p>{standalone ? "Enter your details to get started with DDCM." : t("Your trading journey starts here. Just the basics for now — you can add your photo, username, date of birth, and more anytime from your Profile page.")}</p>

        <form onSubmit={submit}>
          <div className="form-section">
            <div className="form-grid">
              <div className="form-field"><label className="input-label">{t("Full Name")} {<LocalizedText text={"*"}/>}</label><input className="text-input" placeholder={translateUI("Alex Morgan")} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></div>
              <div className="form-field"><label className="input-label">{t("Email Address")} {<LocalizedText text={"*"}/>}</label><input className="text-input" type="email" placeholder={translateUI("you@example.com")} value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div className="form-field"><label className="input-label">{t("Phone Number")} {<LocalizedText text={"*"}/>}</label><input className="text-input" type="tel" placeholder={selectedCountry ? `${selectedCountry.dial} ...` : "+1 555 123 4567"} value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              <div className="form-field">
                <label className="input-label">{t("Country")} {<LocalizedText text={"*"}/>}</label>
                <div className="select-wrap"><select value={country} onChange={(e) => setCountry(e.target.value)} required><option value="">{t("Select your country")}</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></div>
              </div>
              <div className="form-field"><label className="input-label">{t("Password")} {<LocalizedText text={"*"}/>}</label><div className="ddcm-password"><input className="text-input" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={translateUI("At least 8 characters")} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></div>
              <div className="form-field"><label className="input-label">{t("Confirm Password")} {<LocalizedText text={"*"}/>}</label><div className="ddcm-password"><input className="text-input" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder={translateUI("Re-enter your password")} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} /><button type="button" aria-label={showConfirmPassword ? "Hide password" : "Show password"} onClick={() => setShowConfirmPassword(v => !v)}>{showConfirmPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></div>
            </div>
          </div>

          <div className="register-checkboxes">
            <label className="checkbox-row"><input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} required /> {t("I agree to the")} <a href="#" onClick={(e) => e.preventDefault()}>{t("Terms & Conditions")}</a> {<LocalizedText text={"*"}/>}</label>
            <label className="checkbox-row"><input type="checkbox" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} required /> {t("I agree to the")} <a href="#" onClick={(e) => e.preventDefault()}>{t("Privacy Policy")}</a> {<LocalizedText text={"*"}/>}</label>
          </div>

          {error && <p className="form-error-text">{error}</p>}
          <button className="primary-btn full-btn" disabled={submitting}>{submitting ? t("Creating account...") : t("Create account")}<ArrowRight size={17} /></button>
        </form>
        <div className="modal-switch">{t("Already have an account?")} <button onClick={onSwitchToLogin}>{t("Sign in")}</button></div>
        <div className="modal-security"><LockKeyhole size={14} /> {t("Your account is secured with encrypted credentials")}</div>
      </div>
      </div>
    </div>
  );
}
