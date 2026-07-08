import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAuthHeaders } from "@/lib/api";
import Navbar from "@/components/Layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { User, Mail, Lock, Bell, Moon } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "next-themes";

const Profile = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const { user } = useAuth();
  // avoid null dereferences in JSX by defaulting to empty values
  const [profile, setProfile] = useState<{ name: string; email: string; avatar?: string }>(
    (user as any)
      ? { name: user.name || "", email: user.email || "", avatar: (user as any).avatar }
      : { name: "", email: "", avatar: undefined }
  );
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    // If auth already has user info, use it. Otherwise fetch from backend.
    const fetchProfile = async () => {
      if (user) {
        setProfile({ name: user.name, email: user.email });
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
          headers,
        });
        if (!res.ok) return; // silently ignore, keep defaults
        const data = await res.json();
        setProfile({ name: data.name, email: data.email, avatar: data.avatar });
      } catch (err) {
        // ignore error
      }
    };

    fetchProfile();
  }, [user]);

  // keep local toggle in sync when theme changes elsewhere
  useEffect(() => {
    if (theme) setDarkMode(theme === "dark");
  }, [theme]);

  const [photoPreview, setPhotoPreview] = useState<string | null>((user as any)?.avatar || null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Convert selected file to base64 and store in profile.avatar for sending to server
  const handlePhotoChange = (file?: File) => {
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      setProfile({ ...profile, avatar: undefined });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setPhotoPreview(result);
      // store base64 in profile so it gets sent to backend on update
      setProfile({ ...profile, avatar: result });
    };
    reader.readAsDataURL(file);
    setPhotoFile(file);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const headers = {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      };

      // Include avatar (base64) if present in profile state
      const body: any = { name: profile.name, email: profile.email };
      if (profile.avatar) body.avatar = profile.avatar;

      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update profile");

      localStorage.setItem("user", JSON.stringify(data));
      toast.success("Profile updated successfully!");
      window.location.reload();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Could not update profile");
    }
  };

  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Profile & Settings</h1>

        {/* Profile Section */}
        <Card className="shadow-soft mb-6">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6 mb-6">
              <Avatar className="w-24 h-24">
                {photoPreview ? (
                  <AvatarImage src={photoPreview} />
                ) : (
                  <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl">
                    {profile.name ? profile.name.trim().split(/\s+/).map(n => n ? n[0] : "").join("").toUpperCase() : ""}
                  </AvatarFallback>
                )}
              </Avatar>
              <div>
                <input
                  ref={(el) => (inputRef.current = el)}
                  id="avatar-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files && e.target.files[0];
                    if (file) handlePhotoChange(file);
                  }}
                  disabled={!isEditing}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    inputRef.current?.click();
                  }}
                  disabled={!isEditing}
                >
                  Change Photo
                </Button>
                <p className="text-sm text-muted-foreground mt-2">JPG, GIF or PNG. Max size 2MB</p>
              </div>
            </div>

            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="name"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="pl-10"
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="pl-10"
                    disabled={!isEditing}
                  />
                </div>
              </div>

              {isEditing ? (
                <Button type="submit">Save Changes</Button>
              ) : (
                <Button type="button" onClick={(e) => { e.preventDefault(); setIsEditing(true); }}>Edit Profile</Button>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Moon className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Toggle dark theme</p>
                </div>
              </div>
              <Switch
                checked={darkMode}
                onCheckedChange={(val) => {
                  setDarkMode(Boolean(val));
                  setTheme(val ? "dark" : "light");
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive budget alerts</p>
                </div>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Profile;
