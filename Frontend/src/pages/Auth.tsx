import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Wallet, Mail, Lock, User, ArrowRight, TrendingUp, Shield, Zap, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Auth = () => {
  const navigate = useNavigate();
  const { user, login, signup } = useAuth();
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);

  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupForm.name || !signupForm.email || !signupForm.password) {
      toast.error("Please fill in all fields");
      return;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (signupForm.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);
    try {
      await signup(signupForm.name, signupForm.email, signupForm.password);
      toast.success("Account created successfully!");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Signup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error("Please enter your email");
      return;
    }

    setIsForgotLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/forgot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data.message || "If this email exists, a reset link was sent.");
        setIsForgotOpen(false);
        setForgotEmail("");
      } else if (res.status === 404) {
        toast.error("Password reset is not configured on the server. Contact support.");
      } else {
        toast.error(data.message || "Failed to request password reset");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to request password reset");
    } finally {
      setIsForgotLoading(false);
    }
  };

  const features = [
    { icon: TrendingUp, title: "Smart Analytics", description: "Track spending trends with beautiful charts" },
    { icon: Shield, title: "Secure & Private", description: "Your financial data is encrypted and safe" },
    { icon: Zap, title: "Real-time Updates", description: "Instant insights into your finances" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/5 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }}></div>
      </div>

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center relative z-10">
        <div className="hidden lg:flex flex-col gap-10 animate-fade-in">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="bg-primary p-3 rounded-xl shadow-lg">
                <Wallet className="w-8 h-8 text-primary-foreground" />
              </div>
              <span className="text-4xl font-extrabold text-[#1a56db]">
                BudgetPro
              </span>
            </div>

            <h1 className="text-5xl font-extrabold tracking-tight text-[#111827] dark:text-white">
              Take Control of Your
              <span className="block text-[#1a56db] dark:text-blue-500 mt-2">
                Financial Future
              </span>
            </h1>

            <p className="text-xl text-[#6b7280] dark:text-slate-300 leading-relaxed max-w-md">
              Track expenses, set goals, and achieve financial freedom with our powerful budgeting tools.
            </p>
          </div>

          <div className="space-y-4 max-w-md">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="flex items-center gap-4 p-5 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-[#f3f4f6] dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-300 animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="bg-[#1a56db] p-2.5 rounded-lg shadow-blue-200">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#111827] dark:text-white text-lg">{feature.title}</h3>
                    <p className="text-[#6b7280] dark:text-slate-300">{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="w-full animate-scale-in">
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <div className="bg-primary p-3 rounded-xl shadow-lg">
              <Wallet className="w-8 h-8 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold text-[#1a56db]">
              BudgetPro
            </span>
          </div>

          <Card className="shadow-2xl border-none ring-1 ring-black/5 rounded-3xl overflow-hidden bg-card text-card-foreground">
            <CardHeader className="space-y-2 pb-6">
              <CardTitle className="text-3xl font-extrabold text-[#111827] dark:text-white">Welcome!</CardTitle>
              <CardDescription className="text-[#6b7280] dark:text-slate-400">Sign in to your account or create a new one</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-8 bg-[#f3f4f6] dark:bg-slate-800 rounded-2xl p-1.5 h-14">
                  <TabsTrigger value="login" className="rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm text-lg font-semibold text-[#6b7280] dark:text-slate-400 data-[state=active]:text-[#111827] dark:data-[state=active]:text-white">Login</TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm text-lg font-semibold text-[#6b7280] dark:text-slate-400 data-[state=active]:text-[#111827] dark:data-[state=active]:text-white">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="font-bold text-[#111827] dark:text-slate-200">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="you@example.com"
                          value={loginForm.email}
                          onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                          className="pl-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="font-bold text-[#111827] dark:text-slate-200">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="login-password"
                          type={showLoginPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                          className="pl-12 pr-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword(!showLoginPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white focus:outline-none"
                          tabIndex={-1}
                        >
                          {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-14 bg-[#1a56db] hover:bg-[#1e429f] text-white rounded-2xl text-lg font-bold gap-2 shadow-lg shadow-blue-200" disabled={isLoading}>
                      {isLoading ? "Signing in..." : "Sign In"}
                      <ArrowRight className="w-5 h-5" />
                    </Button>
                    <div className="text-center pt-2">
                      <Button
                        type="button"
                        variant="link"
                        className="text-[#1a56db] dark:text-blue-400 font-bold text-lg hover:underline"
                        onClick={() => setIsForgotOpen(true)}
                      >
                        Forgot Password?
                      </Button>
                    </div>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form onSubmit={handleSignup} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name" className="font-bold text-[#111827] dark:text-slate-200">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="John Doe"
                          value={signupForm.name}
                          onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                          className="pl-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="font-bold text-[#111827] dark:text-slate-200">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="you@example.com"
                          value={signupForm.email}
                          onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                          className="pl-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="font-bold text-[#111827] dark:text-slate-200">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="signup-password"
                          type={showSignupPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={signupForm.password}
                          onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                          className="pl-12 pr-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword(!showSignupPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white focus:outline-none"
                          tabIndex={-1}
                        >
                          {showSignupPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-confirm" className="font-bold text-[#111827] dark:text-slate-200">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 w-5 h-5" />
                        <Input
                          id="signup-confirm"
                          type={showSignupConfirmPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={signupForm.confirmPassword}
                          onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                          className="pl-12 pr-12 h-14 bg-[#f9fafb] dark:bg-slate-900 border-[#f3f4f6] dark:border-slate-800 text-[#111827] dark:text-white rounded-2xl text-lg focus:ring-2 focus:ring-[#1a56db]"
                          required
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#9ca3af] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white focus:outline-none"
                          tabIndex={-1}
                        >
                          {showSignupConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-14 bg-[#1a56db] hover:bg-[#1e429f] text-white rounded-2xl text-lg font-bold gap-2 shadow-lg shadow-blue-200" disabled={isLoading}>
                      {isLoading ? "Creating Account..." : "Create Account"}
                      <ArrowRight className="w-5 h-5" />
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isForgotOpen} onOpenChange={setIsForgotOpen}>
        <DialogContent className="sm:max-w-md animate-scale-in">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="forgot-email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="pl-10"
                  required
                  disabled={isForgotLoading}
                />
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsForgotOpen(false)} disabled={isForgotLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={isForgotLoading} className="gap-2">
                {isForgotLoading ? "Sending..." : "Send Reset Link"}
                <Zap className="w-4 h-4" />
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};


export default Auth;
