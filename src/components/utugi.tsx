import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  HeartPulse,
  Home,
  Info,
  LockKeyhole,
  Mail,
  Menu,
  Package,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import utugiLogo from "@/assets/utugi-header-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import type { AccountId, AuthMode, ServiceId } from "@/lib/utugi-search";
import { buildSignupProfileMetadata, normalizeKenyanPhone } from "@/lib/utugi-profile";

interface ServiceOption {
  id: ServiceId;
  eyebrow: string;
  title: string;
  description: string;
  icon: typeof HeartPulse;
}

interface AccountOption {
  id: AccountId;
  eyebrow: string;
  title: string;
  description: string;
  icon: typeof UserRound;
}

const serviceOptions: ServiceOption[] = [
  {
    id: "care",
    eyebrow: "People-first support",
    title: "Nurses & Caregivers",
    description: "Book a caregiver or nurse for yourself or someone you love.",
    icon: HeartPulse,
  },
  {
    id: "equipment",
    eyebrow: "Comfort at home",
    title: "Hospital Equipment",
    description: "Hire essential equipment including wheelchairs, hospital beds, crutches and more.",
    icon: Package,
  },
];

const accountOptions: AccountOption[] = [
  {
    id: "personal",
    eyebrow: "A simple care space",
    title: "Care for myself",
    description: "Book and manage care for yourself or someone you are personally arranging care for.",
    icon: UserRound,
  },
  {
    id: "family",
    eyebrow: "Together, wherever you are",
    title: "Care for family",
    description: "Book and manage care for a family member together with your loved ones.",
    icon: UsersRound,
  },
];

interface SavedProfile {
  fullName: string | null;
  accountType: AccountId;
  identifier: string | null;
}

async function readUserProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, account_type")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  if (data.account_type !== "personal" && data.account_type !== "family") {
    throw new Error("The saved account type is invalid.");
  }
  const accountType: AccountId = data.account_type === "family" ? "family" : "personal";

  return {
    fullName: data.full_name,
    accountType,
  };
}

interface SelectionContextValue {
  service: ServiceId | null;
  account: AccountId | null;
  hydrated: boolean;
  chooseService: (service: ServiceId) => void;
  chooseAccount: (account: AccountId) => void;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

export function UtugiSelectionProvider({ children }: { children: ReactNode }) {
  const [service, setService] = useState<ServiceId | null>(null);
  const [account, setAccount] = useState<AccountId | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedService = window.localStorage.getItem("utugi-service");
    const storedAccount = window.localStorage.getItem("utugi-account");
    setService(storedService === "care" || storedService === "equipment" ? storedService : null);
    setAccount(storedAccount === "personal" || storedAccount === "family" ? storedAccount : null);
    setHydrated(true);
  }, []);

  const chooseService = (nextService: ServiceId) => {
    setService(nextService);
    window.localStorage.setItem("utugi-service", nextService);
  };

  const chooseAccount = (nextAccount: AccountId) => {
    setAccount(nextAccount);
    window.localStorage.setItem("utugi-account", nextAccount);
  };

  return (
    <SelectionContext.Provider value={{ service, account, hydrated, chooseService, chooseAccount }}>
      {children}
    </SelectionContext.Provider>
  );
}

export function useUtugiSelections() {
  const value = useContext(SelectionContext);
  if (!value) {
    throw new Error("Utugi selection state must be used inside UtugiSelectionProvider.");
  }
  return value;
}

export function UtugiHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { service, account } = useUtugiSelections();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const openAuth = (mode: AuthMode) => {
    void navigate({
      to: "/auth",
      search: {
        ...(service ? { service } : {}),
        ...(account ? { account } : {}),
        mode,
      },
    });
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <Link to="/" className="brand-mark" aria-label="Utugi home">
        <img src={utugiLogo.url} alt="Utugi" />
      </Link>
      <div className="header-actions">
        <Button
          className="menu-toggle"
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X size={23} /> : <Menu size={24} />}
        </Button>
        {menuOpen && (
          <div className="menu-popover" role="dialog" aria-label="Utugi menu">
            <div className="menu-popover__topline">
              <span>Utugi menu</span>
              <Button
                className="icon-button icon-button--small"
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </Button>
            </div>
            <p className="menu-intro">A simple way back to your care journey.</p>
            <div className="menu-actions">
              <Button className="menu-entry menu-entry--primary" type="button" variant="outline" onClick={() => openAuth("sign-in")}>
                <span className="menu-entry__icon"><UserRound size={20} /></span>
                <span className="menu-entry__copy"><strong>Sign in</strong><small>Already have a Utugi account? Continue where you left off.</small></span>
                <ArrowRight size={17} />
              </Button>
              <Button className="menu-entry menu-entry--secondary" type="button" variant="outline" onClick={() => openAuth("create-account")}>
                <span className="menu-entry__icon"><UsersRound size={20} /></span>
                <span className="menu-entry__copy"><strong>Create an account</strong><small>Join Utugi and arrange care for yourself or your family.</small></span>
                <ArrowRight size={17} />
              </Button>
            </div>
            <div className="menu-divider" />
            <Button className="menu-link" type="button" variant="ghost" onClick={() => { setMenuOpen(false); void navigate({ to: "/" }); }}>
              <Home size={18} />
              <span>Home</span>
              <ArrowRight size={16} />
            </Button>
            <div className="menu-details">
              <div className="menu-detail"><Info size={17} /><span><strong>About Utugi</strong><small>All your homecare needs under one roof.</small></span></div>
              <div className="menu-detail menu-detail--quiet"><Mail size={17} /><span><strong>Contact us</strong><small>Support contact details coming soon.</small></span></div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export function UtugiFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-brand"><span className="footer-mark"><HeartPulse size={16} /></span><span>utugi</span></div>
      <span>Care, close to home.</span>
    </footer>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { account, chooseService } = useUtugiSelections();

  const selectService = (nextService: ServiceId) => {
    chooseService(nextService);
    void navigate({
      to: "/choose-account",
      search: { service: nextService, ...(account ? { account } : {}) },
    });
  };

  return (
    <section className="home-page page-section">
      <div className="home-intro">
        <div className="eyebrow-pill"><span className="eyebrow-dot" /> Care that comes home</div>
        <h1>All your homecare needs <em>under one roof.</em></h1>
        <p className="intro-copy">Utugi connects you with caregivers, nurses and essential hospital equipment, making it easier to arrange care for yourself or your loved ones.</p>
        <div className="intro-note"><ShieldCheck size={17} /><span>Simple, trusted support for everyday care.</span></div>
      </div>
      <section className="service-panel" aria-labelledby="service-heading">
        <div className="section-heading">
          <span className="step-label">01 <span /> Choose a service</span>
          <h2 id="service-heading">What do you need today?</h2>
        </div>
        <div className="service-list">
          {serviceOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Button className={`choice-card choice-card--${option.id}`} type="button" variant="outline" key={option.id} onClick={() => selectService(option.id)}>
                <span className="card-icon"><Icon size={26} strokeWidth={1.9} /></span>
                <span className="choice-card__body">
                  <span className="choice-card__eyebrow">{option.eyebrow}</span>
                  <strong>{option.title}</strong>
                  <span className="choice-card__description">{option.description}</span>
                </span>
                <span className="card-arrow"><ArrowRight size={19} /></span>
              </Button>
            );
          })}
        </div>
        <p className="selection-hint"><LockKeyhole size={15} /> Your choices stay with you as you continue.</p>
      </section>
    </section>
  );
}

interface AccountPageProps {
  service: ServiceId | null;
  selectedAccount: AccountId | null;
  onBack: () => void;
  onAccountSelect: (account: AccountId) => void;
}

export function AccountPage({ service, selectedAccount, onBack, onAccountSelect }: AccountPageProps) {
  const selectedService = serviceOptions.find((option) => option.id === service);

  if (!selectedService) {
    return (
      <section className="inner-page page-section">
        <p>Choose a service first to continue.</p>
        <Button className="back-button" type="button" variant="ghost" onClick={onBack}><ArrowLeft size={18} /> Back to services</Button>
      </section>
    );
  }

  return (
    <section className="inner-page page-section">
      <Button className="back-button" type="button" variant="ghost" onClick={onBack}><ArrowLeft size={18} /> Back to services</Button>
      <div className="inner-heading">
        <span className="step-label">02 <span /> Your care space</span>
        <h1>Who are you arranging care for?</h1>
        <p>You are exploring <strong>{selectedService.title}</strong>. Choose the account that feels right for you.</p>
      </div>
      <div className="account-grid">
        {accountOptions.map((option) => {
          const Icon = option.icon;
          const isSelected = selectedAccount === option.id;
          return (
            <Button className={`choice-card account-card ${isSelected ? "is-selected" : ""}`} type="button" variant="outline" key={option.id} onClick={() => onAccountSelect(option.id)} aria-pressed={isSelected}>
              <span className="card-icon"><Icon size={26} strokeWidth={1.9} /></span>
              <span className="choice-card__body">
                <span className="choice-card__eyebrow">{option.eyebrow}</span>
                <strong>{option.title}</strong>
                <span className="choice-card__description">{option.description}</span>
              </span>
              <span className="card-arrow"><ArrowRight size={19} /></span>
              {isSelected && <span className="selected-check"><Check size={14} strokeWidth={2.5} /></span>}
            </Button>
          );
        })}
      </div>
      <div className="reassurance-card">
        <span className="reassurance-icon"><UsersRound size={19} /></span>
        <p>Both account types work with every Utugi service. You can always change your choice later.</p>
      </div>
    </section>
  );
}

interface AuthPageProps {
  service: ServiceId | null;
  account: AccountId | null;
  initialMode: AuthMode;
  onBack: () => void;
}

export function AuthPage({ service, account, initialMode, onBack }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registrationAccount, setRegistrationAccount] = useState<AccountId | null>(account);
  const [otp, setOtp] = useState("");
  const [otpReady, setOtpReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedInProfile, setSignedInProfile] = useState<SavedProfile | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setRegistrationAccount(account);
  }, [account, initialMode]);

  useEffect(() => {
    let active = true;
    const restoreProfile = async () => {
      const { data, error: authError } = await supabase.auth.getUser();
      if (!active || authError || !data.user) return;

      try {
        const profile = await readUserProfile(data.user.id);
        if (active && profile) {
          setSignedInProfile({
            ...profile,
            identifier: data.user.email ?? data.user.phone ?? null,
          });
        }
      } catch {
        if (active) setError("Your saved profile couldn’t be loaded. Please try again.");
      }
    };

    void restoreProfile();
    return () => {
      active = false;
    };
  }, []);

  const selectedService = serviceOptions.find((option) => option.id === service);
  const selectedAccount = accountOptions.find((option) => option.id === account);
  const contextLabel = selectedService && selectedAccount
    ? `${selectedService.title} / ${selectedAccount.title}`
    : mode === "sign-in" ? "Sign in for any Utugi service" : "Personal or family account";

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setOtpReady(false);
    setOtp("");
  };

  const changeMethod = (nextMethod: "phone" | "email") => {
    setMethod(nextMethod);
    setError("");
    setNotice("");
    setOtpReady(false);
    setOtp("");
  };

  const showSignedInProfile = async (userId: string, identifier: string | null) => {
    const profile = await readUserProfile(userId);
    if (!profile) {
      setError("Your account is signed in, but its saved profile isn’t available yet.");
      return;
    }
    setSignedInProfile({ ...profile, identifier });
    setNotice(`Welcome${profile.fullName ? `, ${profile.fullName}` : " back"}. Your ${profile.accountType} profile is saved.`);
  };

  const handleSignOut = async () => {
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setBusy(false);
    if (signOutError) {
      setError("We couldn’t sign you out. Please try again.");
      return;
    }
    setSignedInProfile(null);
    setNotice("You’re signed out.");
  };

  const handleForgotPassword = async () => {
    setError("");
    setNotice("");
    if (!email.trim() || !email.includes("@")) {
      setError("Enter your email address to request a reset link.");
      return;
    }

    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    setNotice(resetError
      ? "We couldn’t send a reset link. Check the email address and try again."
      : "If an account uses that email, a password reset link is on its way.");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const accountType = registrationAccount ?? account;
    if (mode === "create-account" && !accountType) {
      setError("Choose a personal or family account to continue.");
      return;
    }
    if (mode === "create-account" && !fullName.trim()) {
      setError("Enter your full name.");
      return;
    }

    if (method === "phone") {
      const normalizedPhone = normalizeKenyanPhone(phone);
      if (!normalizedPhone) {
        setError("Enter a valid phone number to continue.");
        return;
      }
      if (otpReady && !/^\d{6}$/.test(otp)) {
        setError("Enter the 6-digit verification code.");
        return;
      }

      setBusy(true);
      try {
        if (!otpReady) {
          const options = mode === "create-account"
            ? { shouldCreateUser: true, data: buildSignupProfileMetadata(fullName, accountType ?? "personal") }
            : { shouldCreateUser: false };
          const { error: otpError } = await supabase.auth.signInWithOtp({ phone: normalizedPhone, options });
          if (otpError) {
            setError("We couldn’t send a code. Phone sign-in may need SMS delivery setup.");
            return;
          }
          setOtpReady(true);
          setNotice("A verification code was sent by text.");
          return;
        }

        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          phone: normalizedPhone,
          token: otp,
          type: "sms",
        });
        if (verifyError) {
          setError("That code couldn’t be verified. Check it and try again.");
          return;
        }
        if (data.user) {
          await showSignedInProfile(data.user.id, data.user.phone ?? normalizedPhone);
        }
      } catch {
        setError("We couldn’t complete phone sign-in. Please try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password to continue.");
      return;
    }
    if (mode === "create-account") {
      if (password.length < 8) {
        setError("Your password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === "sign-in") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError("That email and password don’t match an account.");
          return;
        }
        if (data.user) await showSignedInProfile(data.user.id, data.user.email ?? null);
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: buildSignupProfileMetadata(fullName, accountType ?? "personal"),
          emailRedirectTo: window.location.origin,
        },
      });
      if (signUpError) {
        setError("We couldn’t create your account with those details. Please check them and try again.");
        return;
      }
      if (data.session && data.user) {
        await showSignedInProfile(data.user.id, data.user.email ?? null);
      } else {
        setNotice("Check your email for a confirmation link. Then return here to sign in.");
      }
    } catch {
      setError("We couldn’t complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-page page-section">
      <Button className="back-button" type="button" variant="ghost" onClick={onBack}><ArrowLeft size={18} /> Change your choices</Button>
      <div className="auth-layout">
        <div className="auth-intro">
          <span className="step-label">03 <span /> Your Utugi account</span>
          <h1>Welcome to care made simpler.</h1>
          <p>{service && account ? "Sign in or create an account to continue arranging care with Utugi." : mode === "sign-in" ? "Sign in once and use your account with any Utugi service." : "Choose a personal or family account, then arrange care across Utugi."}</p>
          <div className={`context-chip ${service && account ? "" : "context-chip--open"}`}>
            <span className="context-chip__icon"><HeartPulse size={16} /></span>
            <span>{contextLabel}</span>
            {service && account && <Button className="context-chip__button" type="button" variant="ghost" size="icon" onClick={onBack} aria-label="Change service and account choices"><ArrowRight size={16} /></Button>}
          </div>
          <div className="auth-trust"><LockKeyhole size={17} /><span>Your service and account choices are saved on this device.</span></div>
        </div>
        <div className="auth-card">
          {signedInProfile && (
            <div className="profile-summary">
              <div className="profile-summary__copy">
                <strong>{signedInProfile.fullName ?? "Utugi account"}</strong>
                <span>{signedInProfile.accountType === "family" ? "Family care space" : "Personal care space"}</span>
                {signedInProfile.identifier && <small>{signedInProfile.identifier}</small>}
              </div>
              <Button type="button" variant="outline" onClick={() => void handleSignOut()} disabled={busy}>Sign out</Button>
            </div>
          )}
          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <Button type="button" role="tab" aria-selected={mode === "sign-in"} className={mode === "sign-in" ? "is-active" : ""} variant="ghost" onClick={() => changeMode("sign-in")}>Sign in</Button>
            <Button type="button" role="tab" aria-selected={mode === "create-account"} className={mode === "create-account" ? "is-active" : ""} variant="ghost" onClick={() => changeMode("create-account")}>Create account</Button>
          </div>
          <div className="auth-card__heading">
            <h2>{mode === "sign-in" ? "Good to see you again." : "Let’s get you started."}</h2>
            <p>{mode === "sign-in" ? "Choose how you would like to access your account." : "Create your account with just a few details."}</p>
          </div>
          <div className="method-switch" role="tablist" aria-label="Sign-in method">
            <Button type="button" role="tab" aria-selected={method === "phone"} className={method === "phone" ? "is-active" : ""} variant="ghost" onClick={() => changeMethod("phone")}><Phone size={16} /> Phone</Button>
            <Button type="button" role="tab" aria-selected={method === "email"} className={method === "email" ? "is-active" : ""} variant="ghost" onClick={() => changeMethod("email")}><Mail size={16} /> Email</Button>
          </div>
          {mode === "create-account" && (
            <fieldset className="account-type-field">
              <legend>Choose your account type</legend>
              <div className="account-type-options">
                {accountOptions.map((option) => {
                  const Icon = option.icon;
                  const isSelected = registrationAccount === option.id;
                  return (
                    <Button className={`account-type-option ${isSelected ? "is-selected" : ""}`} type="button" variant="outline" key={option.id} onClick={() => setRegistrationAccount(option.id)} aria-pressed={isSelected}>
                      <span className="account-type-option__icon"><Icon size={17} /></span>
                      <span><strong>{option.id === "personal" ? "Personal" : "Family"}</strong><small>{option.id === "personal" ? "For one care organiser" : "For care with loved ones"}</small></span>
                      {isSelected && <Check size={16} />}
                    </Button>
                  );
                })}
              </div>
            </fieldset>
          )}
          <form className="auth-form form-stack" onSubmit={handleSubmit} noValidate>
            {mode === "create-account" && (
              <div className="field-group">
                <Label className="field-label" htmlFor="full-name">Full name</Label>
                <Input id="full-name" type="text" autoComplete="name" placeholder="e.g. Amina Wanjiku" value={fullName} onChange={(event) => setFullName(event.target.value)} />
              </div>
            )}
            {method === "phone" ? (
              <div className="field-group">
                <Label className="field-label" htmlFor="phone">Phone number</Label>
                <div className="phone-input">
                  <div className="country-code"><span>KE</span><strong>+254</strong><ChevronDown size={15} /></div>
                  <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="7XX XXX XXX" value={phone} onChange={(event) => setPhone(event.target.value)} />
                </div>
                <span className="field-hint">We’ll use this number for your verification code.</span>
                {otpReady && (
                  <div className="field-group otp-group">
                    <Label className="field-label" htmlFor="otp">Verification code</Label>
                    <Input id="otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Enter 6 digits" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} />
                    <span className="field-hint">Enter the code sent to your phone.</span>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="field-group"><Label className="field-label" htmlFor="email">Email address</Label><div className="input-with-icon"><Mail size={17} /><Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></div></div>
                <div className="field-group"><Label className="field-label" htmlFor="password">Password</Label><div className="password-input"><Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} /><Button className="password-toggle" type="button" variant="ghost" size="icon" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</Button></div></div>
                {mode === "create-account" && <div className="field-group"><Label className="field-label" htmlFor="confirm-password">Confirm password</Label><div className="password-input"><Input id="confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Repeat your password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /><Button className="password-toggle" type="button" variant="ghost" size="icon" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide password" : "Show password"}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</Button></div></div>}
                {mode === "sign-in" && <Button className="forgot-link" type="button" variant="link" onClick={() => void handleForgotPassword()} disabled={busy}>Forgot password?</Button>}
              </>
            )}
            {error && <div className="form-message form-message--error" role="alert">{error}</div>}
            {notice && <div className="form-message form-message--notice" role="status">{notice}</div>}
            <Button className="primary-button auth-submit" type="submit" variant="default" disabled={busy}>{busy ? "Please wait…" : method === "phone" && !otpReady ? "Continue with phone" : mode === "sign-in" ? "Sign in" : "Create account"}<ArrowRight size={18} /></Button>
          </form>
          <p className="auth-footnote"><ShieldCheck size={15} /> Your information stays private and is only used to help arrange care.</p>
        </div>
      </div>
    </section>
  );
}