import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "../store/authStore";
import { authService } from "../services/authService";
import Avatar from "../components/common/Avatar";
import Input from "../components/common/Input";
import Button from "../components/common/Button";

export default function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [profileForm, setProfileForm] = useState({ fullName: user?.fullName || "", bio: user?.bio || "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { user: updated } = await authService.updateProfile(profileForm);
      updateUser(updated);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(passwordForm);
      toast.success("Password changed. Please log in again.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-950 transition-theme">
      <div className="max-w-lg mx-auto px-6 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-gray-500 dark:text-gray-400 text-sm mb-6 hover:text-gray-700 dark:hover:text-gray-200">
          <ArrowLeft size={16} /> Back
        </button>

        <div className="flex items-center gap-4 mb-8">
          <Avatar src={user?.profilePic} name={user?.fullName} size={64} />
          <div>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{user?.fullName}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">@{user?.username}</p>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4 bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 mb-6">
          <h3 className="font-medium text-gray-900 dark:text-gray-100 text-sm">Profile</h3>
          <Input
            label="Full name"
            value={profileForm.fullName}
            onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
          />
          <Input
            label="Bio"
            value={profileForm.bio}
            onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            placeholder="A short bio..."
          />
          <Button type="submit" isLoading={savingProfile}>
            Save profile
          </Button>
        </form>

        <form onSubmit={handlePasswordChange} className="space-y-4 bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800">
          <h3 className="font-medium text-gray-900 dark:text-gray-100 text-sm">Change password</h3>
          <Input
            label="Current password"
            type="password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            required
          />
          <Input
            label="New password"
            type="password"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            required
          />
          <Button type="submit" variant="secondary" isLoading={savingPassword}>
            Change password
          </Button>
        </form>
      </div>
    </div>
  );
}
