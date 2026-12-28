import { FormEvent, useState } from "react";
import { useVault } from "@/context/VaultContext";
import { useBlockchain } from "@/context/BlockchainContext";
import { UserRole } from "@/types/vault";
import { authApi } from "@/services/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Shield,
  Users,
  Wallet,
  CheckCircle2,
  Loader2,
  UserPlus,
  AlertCircle,
  Hash,
  Eye,
  EyeOff,
  LogIn,
} from "lucide-react";

type AuthMode = "login" | "register" | "join";

const LoginPage = () => {
  const { isFirstTime, register, login, loginWithRole } = useVault();
  const { status, wallet, connectWallet, connectWithManagedWallet } = useBlockchain();

  const [mode, setMode] = useState<AuthMode>(isFirstTime ? "register" : "login");
  const [role, setRole] = useState<UserRole>("owner");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState("");
  const [familyNameInput, setFamilyNameInput] = useState("");
  const [familyIdInput, setFamilyIdInput] = useState("");
  const [relationship, setRelationship] = useState("Spouse");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setSuccessMessage("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    setError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

      if (mode === "register") {
        if (!name.trim()) { setError("Please enter your name."); return; }
        if (!isValidEmail) { setError("Please enter a valid email address."); return; }
        if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
        if (password !== confirmPassword) { setError("Passwords do not match."); return; }
        if (!familyNameInput.trim()) { setError("Please enter a family vault name."); return; }

        await register(name.trim(), trimmedEmail, password, familyNameInput.trim());
      } else if (mode === "join") {
        if (!name.trim()) { setError("Please enter your name."); return; }
        if (!isValidEmail) { setError("Please enter a valid email address."); return; }
        if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
        if (password !== confirmPassword) { setError("Passwords do not match."); return; }
        if (!familyIdInput.trim()) { setError("Please enter the Family ID."); return; }

        const result = await authApi.join({
          name: name.trim(),
          email: trimmedEmail,
          password,
          familyId: familyIdInput.trim().toUpperCase(),
          relationship,
        });
        setSuccessMessage(result.message);
      } else {
        if (!trimmedEmail || !password) { setError("Please enter your email and password."); return; }
        if (!isValidEmail) { setError("Please enter a valid email address."); return; }

        const result = await login(trimmedEmail, password);
        if (!result.success) {
          setError("Invalid email or password.");
          return;
        }

        if (result.encryptedWallet) {
          try {
            await connectWithManagedWallet(result.encryptedWallet, password);
          } catch {
            console.warn("Managed wallet auto-connect failed — member can still use the vault");
          }
        }

        loginWithRole(role);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWalletConnect = async () => {
    try {
      setConnecting(true);
      await connectWallet();
    } catch {
      // Error handled in context
    } finally {
      setConnecting(false);
    }
  };

  const cardTitle = mode === "register" ? "Create Your Vault" : mode === "join" ? "Join a Family Vault" : "Welcome Back";
  const cardDesc = mode === "register"
    ? "Set up your encrypted family vault in seconds"
    : mode === "join"
    ? "Enter the Family ID shared by your family head"
    : "Sign in to access your family vault";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-background via-muted/60 to-background p-4">
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 20 }}
            className="mx-auto mb-2"
          >
            <img src="/kudumba-logo.png" alt="Kudumba Vault" className="mx-auto h-28 w-auto object-contain drop-shadow-sm" />
          </motion.div>
          <p className="text-sm text-muted-foreground">
            End-to-end encrypted family document & credential vault
          </p>
        </div>

        <Card className="border border-border/60 bg-card/95 shadow-2xl backdrop-blur-sm">
          <CardHeader className="space-y-4 pb-4">
            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition-all ${
                  mode === "login"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition-all ${
                  mode === "register"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Vault
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "join"}
                onClick={() => switchMode("join")}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition-all ${
                  mode === "join"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Hash className="h-3.5 w-3.5" />
                Join Family
              </button>
            </div>

            <div>
              <CardTitle className="text-xl">{cardTitle}</CardTitle>
              <CardDescription className="mt-1">{cardDesc}</CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <AnimatePresence mode="wait">
                {mode === "register" ? (
                  <motion.div
                    key="reg"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3.5"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-name">Your Name</Label>
                      <Input
                        id="reg-name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="John Johnson"
                        autoComplete="name"
                        autoFocus
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Email</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="john@family.com"
                        autoComplete="email"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-family">Family Vault Name</Label>
                      <Input
                        id="reg-family"
                        value={familyNameInput}
                        onChange={e => setFamilyNameInput(e.target.value)}
                        placeholder="Johnson Family"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-pass">Password</Label>
                      <div className="relative">
                        <Input
                          id="reg-pass"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          autoComplete="new-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-confirm">Confirm Password</Label>
                      <div className="relative">
                        <Input
                          id="reg-confirm"
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          autoComplete="new-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(v => !v)}
                          aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : mode === "join" ? (
                  <motion.div
                    key="join"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3.5"
                  >
                    <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                        <Hash className="h-4 w-4" />
                        Family ID
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Ask your family head for the 8-character Family ID from their Settings or Dashboard page.
                      </p>
                      <Input
                        className="mt-2 text-center font-mono text-lg uppercase tracking-widest"
                        value={familyIdInput}
                        onChange={e => setFamilyIdInput(e.target.value.toUpperCase())}
                        placeholder="E.g. A1B2C3D4"
                        maxLength={8}
                        autoFocus
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="join-name">Your Name</Label>
                      <Input
                        id="join-name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Jane Johnson"
                        autoComplete="name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="join-email">Email</Label>
                      <Input
                        id="join-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="jane@family.com"
                        autoComplete="email"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Relationship</Label>
                      <Select value={relationship} onValueChange={setRelationship}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["Spouse", "Son", "Daughter", "Parent", "Sibling", "Other"].map(r => (
                            <SelectItem key={r} value={r}>{r}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="join-pass">Password</Label>
                      <div className="relative">
                        <Input
                          id="join-pass"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          autoComplete="new-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="join-confirm">Confirm Password</Label>
                      <div className="relative">
                        <Input
                          id="join-confirm"
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          autoComplete="new-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(v => !v)}
                          aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="login"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3.5"
                  >
                    <div className="flex gap-2 rounded-lg bg-muted p-1">
                      <button
                        type="button"
                        onClick={() => setRole("owner")}
                        className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-all ${
                          role === "owner" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Lock className="mr-1.5 inline h-3.5 w-3.5" /> Family Owner
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole("member")}
                        className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-all ${
                          role === "member" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Users className="mr-1.5 inline h-3.5 w-3.5" /> Family Member
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="john@family.com"
                        autoComplete="email"
                        autoFocus
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div role="status" className="flex items-center gap-2 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {!successMessage && (
                <Button type="submit" className="w-full gap-2" size="lg" disabled={submitting}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {mode === "register" ? (
                    <><UserPlus className="h-4 w-4" /> Create Vault</>
                  ) : mode === "join" ? (
                    <><Users className="h-4 w-4" /> Request to Join</>
                  ) : (
                    <><Lock className="h-4 w-4" /> Sign In</>
                  )}
                </Button>
              )}
            </form>

            {mode !== "join" && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">blockchain wallet (optional)</span></div>
                </div>

                {mode === "login" && role === "member" ? (
                  <div className="flex items-center gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/10">
                      <Shield className="h-4 w-4 text-blue-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-blue-600">Auto-Managed Wallet</p>
                      <p className="text-[10px] text-muted-foreground">Your blockchain wallet connects automatically on login — no extensions needed</p>
                    </div>
                  </div>
                ) : status === "connected" && wallet ? (
                  <div className="flex items-center gap-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-green-600">Wallet Connected</p>
                      <p className="truncate font-mono text-[10px] text-muted-foreground">{wallet.address}</p>
                    </div>
                    <Badge variant="outline" className="border-green-500/30 text-[10px] text-green-500">
                      {parseFloat(wallet.balance).toFixed(3)} ETH
                    </Badge>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full gap-2"
                    onClick={handleWalletConnect}
                    disabled={connecting}
                  >
                    {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                    {connecting ? "Connecting MetaMask..." : "Connect MetaMask Wallet"}
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-full border border-border/60 bg-card/60 px-2.5 py-0.5">🔒 AES-256-GCM</span>
          <span className="rounded-full border border-border/60 bg-card/60 px-2.5 py-0.5">🛡️ Zero-Knowledge</span>
          <span className="rounded-full border border-border/60 bg-card/60 px-2.5 py-0.5">🔗 Ethereum Verified</span>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
