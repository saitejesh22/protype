import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface LoginProps {
  onLogin: () => void;
}

interface Account {
  operatorId: string;
  password: string;
}

export function Login({ onLogin }: LoginProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [operatorId, setOperatorId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getAccounts = (): Account[] => {
    try {
      return JSON.parse(localStorage.getItem("radar_demo_accounts") || "[]");
    } catch {
      return [];
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (isRegistering) {
      if (operatorId.trim().length < 3) {
        setError("Operator ID must contain at least 3 characters.");
        return;
      }

      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      const accounts = getAccounts();

      if (accounts.some(
        (account) => account.operatorId.toLowerCase() === operatorId.trim().toLowerCase()
      )) {
        setError("This Operator ID already exists.");
        return;
      }

      accounts.push({
        operatorId: operatorId.trim(),
        password
      });

      localStorage.setItem("radar_demo_accounts", JSON.stringify(accounts));

      setSuccess("Account created successfully! You can now log in.");
      setIsRegistering(false);
      setConfirmPassword("");
      setPassword("");
      return;
    }

    const isDemoAccount =
      operatorId.trim() === "operator" && password === "Radar@2026";

    const registeredAccount = getAccounts().find(
      (account) =>
        account.operatorId.toLowerCase() === operatorId.trim().toLowerCase() &&
        account.password === password
    );

    if (isDemoAccount || registeredAccount) {
      setError("");
      onLogin();
    } else {
      setError("Invalid Operator ID or Password.");
    }
  };

  const switchMode = () => {
    setIsRegistering(!isRegistering);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-black tracking-widest text-amber-400">
            RADAR-AI
          </h1>
          <p className="text-sm text-slate-400 mt-2">
            Real-Time Radio Emergency Intelligence
          </p>
          <p className="text-xs text-emerald-400 mt-5">
            EMERGENCY COMMAND SYSTEM
          </p>
        </div>

        <h2 className="text-xl font-bold text-center mb-6">
          {isRegistering ? "CREATE OPERATOR ACCOUNT" : "OPERATOR LOGIN"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="block text-sm mb-2">Operator ID</label>
            <input
              value={operatorId}
              onChange={(e) => setOperatorId(e.target.value)}
              placeholder="Enter Operator ID"
              autoComplete="username"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                autoComplete={isRegistering ? "new-password" : "current-password"}
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 pr-12 outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {isRegistering && (
            <div>
              <label className="block text-sm mb-2">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 pr-12 outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-rose-400">{error}</p>
          )}

          {success && (
            <p className="text-sm text-emerald-400">{success}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-amber-500 py-3 font-bold text-slate-950 hover:bg-amber-400"
          >
            {isRegistering ? "CREATE ACCOUNT" : "LOGIN TO COMMAND DASHBOARD"}
          </button>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-slate-400">
            {isRegistering
              ? "Already have an account?"
              : "New operator?"}
          </p>
          <button
            type="button"
            onClick={switchMode}
            className="mt-2 text-sm font-bold text-amber-400 hover:text-amber-300"
          >
            {isRegistering ? "BACK TO LOGIN" : "CREATE ACCOUNT"}
          </button>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Hackathon demonstration account
        </p>
      </div>
    </div>
  );
}
