
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  Bell,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  LoaderCircle,
  Mail,
  Smartphone,
  MapPin,
  KeyRound,
  AlertCircle,
} from "lucide-react";

import { api } from "@/lib/api";

type Profile = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  company_name: string;
};

type Preferences = {
  emailNotifications: boolean;
  applicationAlerts: boolean;
  screeningAlerts: boolean;
  interviewAlerts: boolean;
  recruitmentAlerts: boolean;
};

const DEFAULT_PROFILE: Profile = {
  full_name: "",
  email: "",
  phone: "",
  location: "",
  company_name: "",
};

const DEFAULT_PREFERENCES: Preferences = {
  emailNotifications: true,
  applicationAlerts: true,
  screeningAlerts: true,
  interviewAlerts: true,
  recruitmentAlerts: true,
};

const sections = [
  { id: "profile", label: "Profile Information", icon: UserRound },
  { id: "account", label: "Account & Password", icon: LockKeyhole },
  { id: "notifications", label: "Notifications", icon: Bell },
] as const;

type SectionId = (typeof sections)[number]["id"];

const inputClass =
  "mt-1.5 h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500";

const fieldClass = "block text-xs font-medium text-gray-600";

export default function HRSettingsPage() {
  const [activeSection, setActiveSection] =
    useState<SectionId>("profile");

  const [profile, setProfile] =
    useState<Profile>(DEFAULT_PROFILE);

  const [preferences, setPreferences] =
    useState<Preferences>(DEFAULT_PREFERENCES);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  // Load profile and notification preferences.
  useEffect(() => {
    let active = true;

    const loadSettings = async () => {
      setLoading(true);

      try {
        const [profileResponse, preferencesResponse] =
          await Promise.all([
            api.get("/hr-settings/profile/"),
            api.get("/hr-settings/notifications/"),
          ]);

        if (!active) return;

        const data = profileResponse.data || {};
        const savedPreferences = preferencesResponse.data || {};

        const loadedProfile: Profile = {
          full_name: data.full_name || "",
          email: data.email || "",
          phone: data.phone || "",
          location: data.location || "",
          company_name: data.company_name || "",
        };

        const loadedPreferences: Preferences = {
          emailNotifications:
            savedPreferences.email_notifications ?? true,
          applicationAlerts:
            savedPreferences.application_alerts ?? true,
          screeningAlerts:
            savedPreferences.screening_alerts ?? true,
          interviewAlerts:
            savedPreferences.interview_alerts ?? true,
          recruitmentAlerts:
            savedPreferences.recruitment_alerts ?? true,
        };

        setProfile(loadedProfile);
        setPreferences(loadedPreferences);

        // Synchronize cached account information.
        try {
          const storedUser = localStorage.getItem("user");

          if (storedUser) {
            const user = JSON.parse(storedUser);

            localStorage.setItem(
              "user",
              JSON.stringify({
                ...user,
                full_name: loadedProfile.full_name,
                first_name: loadedProfile.full_name,
                email: loadedProfile.email,
                phone: loadedProfile.phone,
                location: loadedProfile.location,
                company_name: loadedProfile.company_name,
              })
            );
          }
        } catch {
          // Ignore invalid cached user information.
        }
      } catch (err: any) {
        if (!active) return;

        setError(
          err.response?.data?.detail ||
            "Unable to load HR settings. Please check your connection."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  // Update profile form fields.
  const updateProfile = (key: keyof Profile, value: string) => {
    setProfile((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // Save profile information.
  const saveProfile = async () => {
    clearFeedback();

    if (!profile.full_name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.patch(
        "/hr-settings/profile/",
        {
          full_name: profile.full_name.trim(),
          phone: profile.phone,
          location: profile.location,
          company_name: profile.company_name,
        }
      );

      const updated = response.data?.profile || response.data;

      const updatedProfile: Profile = {
        ...profile,
        full_name: updated.full_name ?? profile.full_name,
        email: updated.email ?? profile.email,
        phone: updated.phone ?? profile.phone,
        location: updated.location ?? profile.location,
        company_name:
          updated.company_name ?? profile.company_name,
      };

      setProfile(updatedProfile);

      // Update cached user information.
      try {
        const storedUser = localStorage.getItem("user");

        if (storedUser) {
          const user = JSON.parse(storedUser);

          localStorage.setItem(
            "user",
            JSON.stringify({
              ...user,
              full_name: updatedProfile.full_name,
              first_name: updatedProfile.full_name,
              email: updatedProfile.email,
              phone: updatedProfile.phone,
              location: updatedProfile.location,
              company_name: updatedProfile.company_name,
            })
          );
        }
      } catch {
        // Ignore cache errors.
      }

      // Immediately update the sidebar.
      window.dispatchEvent(
        new CustomEvent("hr-profile-updated", {
          detail: updatedProfile,
        })
      );

      setMessage("Profile information updated successfully.");
    } catch (err: any) {
      const errors = err.response?.data;

      setError(
        errors?.full_name?.[0] ||
          errors?.phone?.[0] ||
          errors?.location?.[0] ||
          errors?.detail ||
          "Unable to update profile information."
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle notification preferences.
  const togglePreference = (key: keyof Preferences) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  // Save notification preferences.
  const savePreferences = async () => {
    clearFeedback();
    setSaving(true);

    try {
      const response = await api.patch(
        "/hr-settings/notifications/",
        {
          email_notifications: preferences.emailNotifications,
          application_alerts: preferences.applicationAlerts,
          screening_alerts: preferences.screeningAlerts,
          interview_alerts: preferences.interviewAlerts,
          recruitment_alerts: preferences.recruitmentAlerts,
        }
      );

      const saved = response.data?.preferences || response.data;

      setPreferences({
        emailNotifications: saved.email_notifications,
        applicationAlerts: saved.application_alerts,
        screeningAlerts: saved.screening_alerts,
        interviewAlerts: saved.interview_alerts,
        recruitmentAlerts: saved.recruitment_alerts,
      });

      setMessage("Notification preferences updated successfully.");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to save notification preferences."
      );
    } finally {
      setSaving(false);
    }
  };

  // Change account password.
  const handlePasswordSubmit = async () => {
    clearFeedback();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.post(
        "/hr-settings/change-password/",
        {
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setMessage(
        response.data?.message || "Password changed successfully."
      );
    } catch (err: any) {
      const errors = err.response?.data;

      setError(
        errors?.current_password?.[0] ||
          errors?.new_password?.[0] ||
          errors?.confirm_password?.[0] ||
          errors?.detail ||
          errors?.non_field_errors?.[0] ||
          "Unable to change password."
      );
    } finally {
      setSaving(false);
    }
  };

  // Profile section.
  const renderProfile = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
          <LoaderCircle size={16} className="animate-spin" />
          Loading profile...
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700">
              {profile.full_name.trim()
                ? profile.full_name.trim().charAt(0).toUpperCase()
                : "HR"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                {profile.full_name || "HR Administrator"}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Human Resources
              </p>

              <p className="mt-1 text-[10px] text-gray-400">
                Profile details
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={fieldClass}>
              <span className="flex items-center gap-2">
                <UserRound size={13} />
                Full Name
              </span>

              <input
                value={profile.full_name}
                onChange={(e) =>
                  updateProfile("full_name", e.target.value)
                }
                placeholder="Enter your full name"
                className={inputClass}
              />
            </label>

            <label className={fieldClass}>
              <span className="flex items-center gap-2">
                <Mail size={13} />
                Email Address
              </span>

              <input
                type="email"
                value={profile.email}
                readOnly
                className={`${inputClass} cursor-not-allowed bg-gray-50`}
              />
            </label>

            <label className={fieldClass}>
              <span className="flex items-center gap-2">
                <Smartphone size={13} />
                Phone Number
              </span>

              <input
                type="tel"
                value={profile.phone}
                onChange={(e) =>
                  updateProfile("phone", e.target.value)
                }
                placeholder="Enter phone number"
                className={inputClass}
              />
            </label>

            <label className={fieldClass}>
              <span className="flex items-center gap-2">
                <MapPin size={13} />
                Location
              </span>

              <input
                value={profile.location}
                onChange={(e) =>
                  updateProfile("location", e.target.value)
                }
                placeholder="Enter your location"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={saveProfile}
              disabled={saving}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </>
      )}
    </div>
  );

  // Account and password section.
  const renderAccount = () => (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <KeyRound size={18} />
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-800">
              Change Password
            </p>

            <p className="mt-1 text-[10px] text-gray-500">
              Use a strong password with at least 8 characters.
            </p>
          </div>
        </div>

        <div className="mt-5 max-w-lg space-y-4">
          {[
            {
              label: "Current Password",
              value: currentPassword,
              setter: setCurrentPassword,
            },
            {
              label: "New Password",
              value: newPassword,
              setter: setNewPassword,
            },
            {
              label: "Confirm New Password",
              value: confirmPassword,
              setter: setConfirmPassword,
            },
          ].map((field) => (
            <label key={field.label} className={fieldClass}>
              {field.label}

              <div className="relative">
                <input
                  type={showPasswords ? "text" : "password"}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  className={`${inputClass} pr-10`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPasswords((previous) => !previous)
                  }
                  aria-label={
                    showPasswords ? "Hide passwords" : "Show passwords"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPasswords ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </label>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={handlePasswordSubmit}
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <LockKeyhole size={14} />
            )}

            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>
      </div>
    </div>
  );

  // Notification preferences section.
  const renderNotifications = () => {
    const items = [
      {
        key: "emailNotifications" as const,
        title: "Email Notifications",
        description:
          "Receive important recruitment updates through email.",
      },
      {
        key: "applicationAlerts" as const,
        title: "New Applications",
        description:
          "Get notified when candidates apply for job openings.",
      },
      {
        key: "screeningAlerts" as const,
        title: "Resume Screening",
        description:
          "Receive updates when AI resume screening is completed.",
      },
      {
        key: "interviewAlerts" as const,
        title: "Interview Updates",
        description:
          "Get notified about interview schedules and results.",
      },
      {
        key: "recruitmentAlerts" as const,
        title: "Recruitment Updates",
        description:
          "Receive candidate shortlisting and hiring updates.",
      },
    ];

    return (
      <div className="space-y-5">
        <div className="divide-y divide-gray-100">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-800">
                  {item.title}
                </p>

                <p className="mt-1 text-[10px] leading-4 text-gray-500">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={preferences[item.key]}
                aria-label={item.title}
                onClick={() => togglePreference(item.key)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition ${
                  preferences[item.key] ? "bg-blue-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
                    preferences[item.key]
                      ? "left-[18px]"
                      : "left-0.5"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={savePreferences}
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}

            {saving ? "Saving..." : "Save Preferences"}
          </button>
        </div>

        <p className="text-[10px] text-gray-400">
          Notification preferences are saved to your HR account.
        </p>
      </div>
    );
  };

  const activeLabel =
    sections.find((section) => section.id === activeSection)?.label;

  return (
    <main className="w-full min-w-0 space-y-4 px-5 py-5 sm:px-6">
      <div>
        <h1 className="text-[17px] font-semibold text-[#284365]">
          Settings
        </h1>

        <p className="mt-1 text-[10px] text-[#91a0b3]">
          Manage your HR account and workspace preferences.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:flex-row">
        {/* Settings navigation */}
        <aside className="w-full shrink-0 rounded-lg border border-gray-200 bg-white p-3 lg:w-60">
          <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Settings Menu
          </p>

          <div className="flex gap-1 overflow-x-auto lg:flex-col">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(section.id);
                    clearFeedback();
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-medium transition lg:w-full ${
                    activeSection === section.id
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Icon size={16} />
                  {section.label}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main settings content */}
        <section className="min-w-0 flex-1 overflow-hidden rounded-lg border border-gray-200 bg-white">
          {/* Single common heading for every tab */}
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-gray-900">
              {activeLabel}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Manage your HR workspace preferences and account information.
            </p>
          </div>

          <div className="space-y-5 p-5">
            {message && (
              <div className="flex items-center gap-2 rounded-md bg-green-50 px-3 py-2.5 text-xs text-green-700">
                <CheckCircle2 size={15} />
                {message}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2.5 text-xs text-red-600">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            {activeSection === "profile" && renderProfile()}
            {activeSection === "account" && renderAccount()}
            {activeSection === "notifications" && renderNotifications()}
          </div>
        </section>
      </div>
    </main>
  );
}
