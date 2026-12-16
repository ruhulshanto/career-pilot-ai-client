"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import {
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe,
  GraduationCap,
  Layers,
  Loader2,
  Save,
  Sparkles,
  User,
} from "lucide-react";
import { ProfileImagePreview } from "@/shared/components/ui/profile-image-preview";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { useToast } from "@/shared/hooks/use-toast";
import { profileApi, type UserProfile } from "@/services/api/profile";
import {
  buildProfileUpdatePayload,
  emptyProfileDraft,
  hasProfileFieldChanged,
  normalizePreferredWorkMode,
  preferredWorkModeOptions,
  profileSocialLinkKeys,
  validateProfileUpdatePayload,
  type ProfileDraft,
} from "../lib/profile-payload";
import { getPublicImageUrl } from "@/shared/utils/image";
import { ProfileImageEditor } from "./profile-image-editor";
import { ProfileLoading } from "@/shared/components/loading/loading-system";
import { cn } from "@/shared/lib/utils";
import {
  ProfileField,
  ProfileTagEditor,
  ProfileTextArea,
  SettingsSubGroup,
  StructuredRecordEditor,
  SwitchControl,
  type RecordFieldSpec,
} from "./profile-section-editors";

type ProfileSectionTab =
  | "identity"
  | "career"
  | "skills"
  | "credentials"
  | "links";

const profileTabs: Array<{
  id: ProfileSectionTab;
  label: string;
  icon: typeof User;
}> = [
  { id: "identity", label: "Identity & Bio", icon: User },
  { id: "career", label: "Career & Preferences", icon: BriefcaseBusiness },
  { id: "skills", label: "Skills & Languages", icon: Layers },
  { id: "credentials", label: "Education & Projects", icon: GraduationCap },
  { id: "links", label: "Links & Privacy", icon: Globe },
];

const jobTypePresets = [
  "Full-time",
  "Part-time",
  "Contract",
  "Freelance",
  "Internship",
];

const skillSuggestions = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "PostgreSQL",
  "System Design",
  "Python",
  "Docker",
  "AWS",
];

const languageSuggestions = ["English", "Bangla", "Hindi", "Arabic", "Spanish"];

const educationFields: RecordFieldSpec[] = [
  { key: "school", label: "School / University", placeholder: "e.g. Dhaka University" },
  { key: "degree", label: "Degree / Program", placeholder: "e.g. B.Sc. in Computer Science" },
  { key: "fieldOfStudy", label: "Field of Study", placeholder: "e.g. Software Engineering" },
  { key: "startYear", label: "Start Year", placeholder: "e.g. 2020" },
  { key: "year", label: "Graduation / End Year", placeholder: "e.g. 2024" },
  { key: "grade", label: "Grade / CGPA", placeholder: "e.g. 3.85 / 4.00" },
  {
    key: "highlights",
    label: "Key Coursework or Honors",
    placeholder: "Dean's list, thesis topic, or relevant activities",
    multiline: true,
    fullWidth: true,
  },
];

const certificationFields: RecordFieldSpec[] = [
  { key: "title", label: "Certification Name", placeholder: "e.g. AWS Solutions Architect" },
  { key: "issuer", label: "Issuing Organization", placeholder: "e.g. Amazon Web Services" },
  { key: "issueDate", label: "Issue Date", placeholder: "e.g. Jan 2026" },
  { key: "expiryDate", label: "Expiry Date", placeholder: "e.g. No expiry or Jan 2029" },
  { key: "credentialId", label: "Credential ID", placeholder: "e.g. AWS-ASA-98231" },
  { key: "url", label: "Credential Verification URL", placeholder: "https://..." },
];

const projectFields: RecordFieldSpec[] = [
  { key: "title", label: "Project Title", placeholder: "e.g. Career Pilot Analytics" },
  { key: "role", label: "Your Role", placeholder: "e.g. Lead Full-Stack Engineer" },
  { key: "duration", label: "Timeline / Year", placeholder: "e.g. 3 months · 2026" },
  { key: "technologies", label: "Technologies (comma-separated)", placeholder: "Next.js, TypeScript, Prisma" },
  {
    key: "url",
    label: "Repository or Live Demo URL",
    placeholder: "https://github.com/...",
    fullWidth: true,
  },
  {
    key: "description",
    label: "Outcome & Measurable Impact",
    placeholder: "Describe what you built, architecture decisions, and measurable results...",
    multiline: true,
    fullWidth: true,
  },
];

const socialLinkMetadata: Record<
  (typeof profileSocialLinkKeys)[number],
  { label: string; placeholder: string; hint: string }
> = {
  linkedin: {
    label: "LinkedIn Profile",
    placeholder: "https://linkedin.com/in/your-handle",
    hint: "Used by recruiters and public portfolio visitors.",
  },
  github: {
    label: "GitHub Profile",
    placeholder: "https://github.com/your-handle",
    hint: "Showcases engineering activity and repositories.",
  },
  portfolio: {
    label: "Case Studies / Portfolio",
    placeholder: "https://yourportfolio.dev",
    hint: "Primary design, research, or engineering showcase URL.",
  },
  website: {
    label: "Personal Website / Blog",
    placeholder: "https://yourdomain.com",
    hint: "Optional personal homepage, Substack, or technical blog.",
  },
};

const getErrorMessage = (error: unknown) => {
  if (error && typeof error === "object") {
    const maybeError = error as {
      message?: unknown;
      details?: unknown;
    };

    if (typeof maybeError.details === "string") return maybeError.details;
    if (
      maybeError.details &&
      typeof maybeError.details === "object" &&
      "issues" in maybeError.details &&
      Array.isArray((maybeError.details as { issues?: unknown }).issues)
    ) {
      const issues = (maybeError.details as {
        issues: Array<{ field?: unknown; message?: unknown }>;
      }).issues;

      return issues
        .map((issue) => {
          const field = typeof issue.field === "string" ? issue.field : "field";
          const message =
            typeof issue.message === "string" ? issue.message : "Invalid value";
          return `${field}: ${message}`;
        })
        .join(" ");
    }
    if (
      maybeError.details &&
      typeof maybeError.details === "object" &&
      "fieldErrors" in maybeError.details
    ) {
      const fieldErrors = (maybeError.details as {
        fieldErrors?: Record<string, string[]>;
      }).fieldErrors;

      if (fieldErrors) {
        const messages = Object.entries(fieldErrors).flatMap(([field, errors]) =>
          errors.map((message) => `${field}: ${message}`),
        );
        if (messages.length > 0) return messages.join(" ");
      }
    }
    if (Array.isArray(maybeError.details) && maybeError.details.length > 0) {
      return maybeError.details
        .map((item) =>
          item && typeof item === "object" && "message" in item
            ? String((item as { message?: unknown }).message)
            : String(item),
        )
        .join(" ");
    }
    if (typeof maybeError.message === "string") return maybeError.message;
  }

  if (error instanceof Error) return error.message;
  return "Please check your connection and try again.";
};

const getSaveToastFeedback = (
  previous: UserProfile | undefined,
  next: Partial<UserProfile>,
) => {
  if (!previous) {
    return {
      title: "Profile updated successfully",
      description: "Your professional profile changes were saved.",
    };
  }

  const changedSections = [
    hasProfileFieldChanged(previous.profileSkills, next.profileSkills) ? "skills" : null,
    hasProfileFieldChanged(previous.education, next.education) ? "education" : null,
    hasProfileFieldChanged(previous.profileCertifications, next.profileCertifications)
      ? "certifications"
      : null,
    hasProfileFieldChanged(previous.profileProjects, next.profileProjects) ? "projects" : null,
    hasProfileFieldChanged(previous.socialLinks, next.socialLinks) ? "social links" : null,
  ].filter((item): item is string => item !== null);

  if (changedSections.length === 1) {
    const section = changedSections[0];
    const titleBySection: Record<string, string> = {
      skills: "Skills updated",
      education: "Education updated",
      certifications: "Certifications updated",
      projects: "Projects updated",
      "social links": "Social links updated",
    };

    return {
      title: titleBySection[section] ?? "Profile updated successfully",
      description: `Your ${section} section was saved successfully.`,
    };
  }

  if (changedSections.length > 1) {
    return {
      title: "Profile updated successfully",
      description: `Saved updates to ${changedSections.join(", ")}.`,
    };
  }

  return {
    title: "Profile updated successfully",
    description: "Your professional profile changes were saved.",
  };
};

export function ProfileForm() {
  const queryClient = useQueryClient();
  const { setUser, role } = useAuthStore();
  const { dismiss, toast } = useToast();
  const [activeTab, setActiveTab] = useState<ProfileSectionTab>("identity");
  const [draft, setDraft] = useState<ProfileDraft>(emptyProfileDraft);
  const [imageError, setImageError] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");
  const [languageInput, setLanguageInput] = useState("");
  const [specialtyInput, setSpecialtyInput] = useState("");
  const [expertiseInput, setExpertiseInput] = useState("");

  // Optional child helper states for salary composer
  const [salaryCurrency, setSalaryCurrency] = useState("USD");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [salaryCycle, setSalaryCycle] = useState("yr");

  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileApi.getMe,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!profileQuery.data) return;
    setImageError(false);
    setDraft({
      ...profileQuery.data,
      preferredWorkMode: normalizePreferredWorkMode(profileQuery.data.preferredWorkMode),
      socialLinks: profileQuery.data.socialLinks ?? {},
      education: (profileQuery.data.education as Array<Record<string, string>>) ?? [],
      profileCertifications:
        (profileQuery.data.profileCertifications as Array<Record<string, string>>) ?? [],
      profileProjects:
        (profileQuery.data.profileProjects as Array<Record<string, string>>) ?? [],
      profileSkills: profileQuery.data.profileSkills ?? [],
      languages: profileQuery.data.languages ?? [],
      mentorSpecialties: profileQuery.data.mentorSpecialties ?? [],
      mentorExpertise: profileQuery.data.mentorExpertise ?? [],
    });
  }, [profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: profileApi.updateMe,
    onSuccess: (profile, submittedDraft) => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      setUser(profile);
      setDraft({
        ...profile,
        preferredWorkMode: normalizePreferredWorkMode(profile.preferredWorkMode),
        socialLinks: profile.socialLinks ?? {},
        education: (profile.education as Array<Record<string, string>>) ?? [],
        profileCertifications:
          (profile.profileCertifications as Array<Record<string, string>>) ?? [],
        profileProjects:
          (profile.profileProjects as Array<Record<string, string>>) ?? [],
        profileSkills: profile.profileSkills ?? [],
        languages: profile.languages ?? [],
        mentorSpecialties: profile.mentorSpecialties ?? [],
        mentorExpertise: profile.mentorExpertise ?? [],
      });
      const feedback = getSaveToastFeedback(profileQuery.data, submittedDraft);
      dismiss();
      toast({
        variant: "success",
        title: feedback.title,
        description: feedback.description,
      });
    },
    onError: (error) => {
      dismiss();
      toast({
        variant: "destructive",
        title: "Profile update failed",
        description: getErrorMessage(error),
      });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: profileApi.uploadPhoto,
    onSuccess: (profile) => {
      setImageError(false);
      setUser(profile);
      setDraft((current) => ({ ...current, avatarUrl: profile.avatarUrl }));
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      dismiss();
      toast({
        variant: "success",
        title: "Profile photo uploaded",
        description: "Your new profile photo is ready for your portfolio.",
      });
    },
    onError: (error) => {
      dismiss();
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: getErrorMessage(error),
      });
    },
  });

  const fullName = useMemo(
    () => [draft.firstName, draft.lastName].filter(Boolean).join(" ").trim(),
    [draft.firstName, draft.lastName],
  );

  const completeness = useMemo(() => {
    const checks = [
      Boolean(draft.firstName && draft.lastName),
      Boolean(draft.headline?.trim()),
      Boolean(draft.bio?.trim()),
      Boolean(draft.targetRole?.trim()),
      Boolean(draft.location?.trim()),
      (draft.profileSkills?.length ?? 0) >= 3,
      (draft.education?.length ?? 0) > 0 || (draft.profileProjects?.length ?? 0) > 0,
      Object.values(draft.socialLinks ?? {}).some((v) => Boolean(v?.trim())),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [draft]);

  const setField = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const setSocial = (key: (typeof profileSocialLinkKeys)[number], value: string) => {
    setDraft((current) => ({
      ...current,
      socialLinks: { ...(current.socialLinks ?? {}), [key]: value },
    }));
  };

  const addTextItem = (
    key: "profileSkills" | "languages" | "mentorSpecialties" | "mentorExpertise",
    value: string,
  ) => {
    const clean = value.trim();
    if (!clean) return;
    setDraft((current) => ({
      ...current,
      [key]: Array.from(new Set([...(current[key] ?? []), clean])),
    }));
  };

  const removeTextItem = (
    key: "profileSkills" | "languages" | "mentorSpecialties" | "mentorExpertise",
    value: string,
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: (current[key] ?? []).filter((item) => item !== value),
    }));
  };

  const addRecord = (
    key: "education" | "profileCertifications" | "profileProjects",
    value: Record<string, string>,
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: [...(current[key] ?? []), value],
    }));
  };

  const updateRecord = (
    key: "education" | "profileCertifications" | "profileProjects",
    index: number,
    value: Record<string, string>,
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: (current[key] ?? []).map((item, idx) => (idx === index ? value : item)),
    }));
  };

  const removeRecord = (
    key: "education" | "profileCertifications" | "profileProjects",
    index: number,
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: (current[key] ?? []).filter((_item, itemIndex) => itemIndex !== index),
    }));
  };

  const applySalaryHelper = (
    currency: string,
    minVal: string,
    maxVal: string,
    cycle: string,
  ) => {
    const cleanMin = minVal.trim();
    const cleanMax = maxVal.trim();
    if (!cleanMin && !cleanMax) return;
    const rangeText =
      cleanMin && cleanMax
        ? `${currency} ${cleanMin} - ${cleanMax} / ${cycle}`
        : `${currency} ${cleanMin || cleanMax} / ${cycle}`;
    setField("preferredSalaryRange", rangeText);
  };

  const handleSave = () => {
    if (updateMutation.isPending) return;
    const payload = buildProfileUpdatePayload(draft);
    const validationMessage = validateProfileUpdatePayload(payload);

    if (validationMessage) {
      dismiss();
      toast({
        variant: "destructive",
        title: "Profile update failed",
        description: validationMessage,
      });
      return;
    }

    updateMutation.mutate(payload);
  };

  if (profileQuery.isLoading) {
    return <ProfileLoading />;
  }

  const showMentorFields =
    role === "MENTOR" ||
    role === "ADMIN" ||
    profileQuery.data?.role === "MENTOR" ||
    profileQuery.data?.role === "ADMIN" ||
    (draft.mentorSpecialties?.length ?? 0) > 0 ||
    (draft.mentorExpertise?.length ?? 0) > 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Identity Hero & Completeness Card */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <ProfileImagePreview avatarUrl={draft.avatarUrl} name={fullName}>
                <div className="flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/40 ring-2 ring-primary/15 ring-offset-2 ring-offset-background transition-opacity hover:opacity-90">
                  {draft.avatarUrl && !imageError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getPublicImageUrl(draft.avatarUrl) ?? ""}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <User className="h-9 w-9 text-muted-foreground" />
                  )}
                </div>
              </ProfileImagePreview>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mb-0 text-xl font-bold tracking-tight text-foreground">
                    {fullName || "Complete your name"}
                  </h2>
                  {draft.isPublicProfile && draft.username ? (
                    <Link
                      href={`/u/${draft.username}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                    >
                      Public portfolio
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>
                <p className="mb-0 text-xs text-muted-foreground">
                  @{draft.username || "username"}
                  {draft.targetRole ? ` · Target: ${draft.targetRole}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex h-8 cursor-pointer items-center justify-center rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold shadow-sm transition hover:bg-muted/70">
                    {uploadMutation.isPending ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <Camera className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    )}
                    {uploadMutation.isPending ? "Uploading..." : "Change photo"}
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadMutation.isPending}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 1 * 1024 * 1024) {
                          toast({
                            variant: "destructive",
                            title: "File too large",
                            description: "Profile photo must be less than 1MB.",
                          });
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => setSelectedImage(reader.result as string);
                        reader.readAsDataURL(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-muted-foreground">
                    JPG, PNG, WebP · Max 1MB
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
              <div className="w-full min-w-[200px] rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 sm:w-56">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">Profile completeness</span>
                  <span className="font-bold text-primary tabular-nums">{completeness}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${completeness}%` }}
                  />
                </div>
              </div>

              <Button
                type="button"
                className="h-10 rounded-xl px-5 text-xs font-semibold shadow-sm shadow-primary/20"
                onClick={handleSave}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                )}
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Sub-section Tabs */}
        <CardContent className="p-3 sm:px-6 sm:py-3.5">
          <div
            role="tablist"
            aria-label="Profile sections"
            className="flex flex-wrap items-center gap-1.5"
          >
            {profileTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {selectedImage && (
        <ProfileImageEditor
          image={selectedImage}
          onCancel={() => setSelectedImage(null)}
          onConfirm={(croppedBlob) => {
            const file = new File([croppedBlob], "profile-photo.jpg", {
              type: "image/jpeg",
            });
            uploadMutation.mutate(file);
            setSelectedImage(null);
          }}
        />
      )}

      {/* TAB 1: IDENTITY & CONTACT */}
      {activeTab === "identity" && (
        <div className="space-y-5">
          <SettingsSubGroup
            title="Personal Identity"
            description="Your display name, handle, and headline featured on your public portfolio."
            badge="Required"
          >
            <ProfileField
              label="First name"
              value={draft.firstName}
              placeholder="Enter first name"
              onChange={(value) => setField("firstName", value)}
            />
            <ProfileField
              label="Last name"
              value={draft.lastName}
              placeholder="Enter last name"
              onChange={(value) => setField("lastName", value)}
            />
            <ProfileField
              label="Username"
              value={draft.username}
              placeholder="your_handle"
              hint={draft.username ? `Public URL: /u/${draft.username}` : "Letters, numbers, - or _"}
              onChange={(value) => setField("username", value)}
            />
            <ProfileField
              label="Professional headline"
              value={draft.headline}
              maxLength={160}
              placeholder="e.g. Senior Frontend Engineer · React & Design Systems"
              onChange={(value) => setField("headline", value)}
            />
            <ProfileTextArea
              label="About / Bio"
              value={draft.bio}
              maxLength={1200}
              placeholder="Write a concise summary of your background, strengths, and career focus..."
              onChange={(value) => setField("bio", value)}
            />
          </SettingsSubGroup>

          <SettingsSubGroup
            title="Contact & Location"
            description="Direct contact metadata used across applications and public recruiter previews."
          >
            <ProfileField
              label="Account Email"
              value={draft.email ?? ""}
              readOnly
              hint="Verified login email. Visibility controlled in Links & Privacy."
            />
            <ProfileField
              label="Phone number"
              value={draft.phoneNumber}
              placeholder="+880 1XXX-XXXXXX"
              onChange={(value) => setField("phoneNumber", value)}
            />
            <ProfileField
              label="City / Country Location"
              value={draft.location}
              placeholder="e.g. Dhaka, Bangladesh"
              className="md:col-span-2"
              onChange={(value) => setField("location", value)}
            />
          </SettingsSubGroup>
        </div>
      )}

      {/* TAB 2: CAREER & PREFERENCES */}
      {activeTab === "career" && (
        <div className="space-y-5">
          <SettingsSubGroup
            title="Current Role & Career Target"
            description="Signals used by Career Pilot AI for job matching, CV alignment, and roadmaps."
          >
            <ProfileField
              label="Current position"
              value={draft.currentPosition}
              placeholder="e.g. Software Engineer"
              onChange={(value) => setField("currentPosition", value)}
            />
            <ProfileField
              label="Current company"
              value={draft.currentCompany}
              placeholder="e.g. Acme Tech"
              onChange={(value) => setField("currentCompany", value)}
            />
            <ProfileField
              label="Target role"
              value={draft.targetRole}
              placeholder="e.g. Platform Analytics Lead"
              onChange={(value) => setField("targetRole", value)}
            />
            <ProfileField
              label="Years of experience"
              type="number"
              value={draft.yearsExperience ?? ""}
              placeholder="0 - 60"
              onChange={(value) =>
                setField("yearsExperience", value === "" ? null : Number(value))
              }
            />
            <ProfileTextArea
              label="Experience summary"
              value={draft.experienceSummary}
              maxLength={1600}
              placeholder="Highlight leadership scope, scale metrics, or domain impact..."
              onChange={(value) => setField("experienceSummary", value)}
            />
          </SettingsSubGroup>

          <SettingsSubGroup
            title="Job Search Preferences"
            description="Customize your ideal engagement format, work mode, and compensation target."
          >
            {/* Child Group: Preferred Job Type */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-semibold text-foreground">
                Preferred job type
              </label>
              <div className="flex flex-wrap gap-1.5">
                {jobTypePresets.map((preset) => {
                  const selected =
                    (draft.preferredJobType ?? "").trim().toLowerCase() ===
                    preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setField("preferredJobType", preset)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        selected
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border/75 bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <ProfileField
                label="Custom job type value"
                value={draft.preferredJobType}
                placeholder="e.g. Full-time"
                onChange={(value) => setField("preferredJobType", value)}
              />
            </div>

            {/* Child Group: Preferred Work Mode Segmented Selector */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-semibold text-foreground">
                Preferred work mode
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {preferredWorkModeOptions.map((option) => {
                  const currentMode = normalizePreferredWorkMode(draft.preferredWorkMode) ?? "";
                  const selected = currentMode === option.value;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() =>
                        setField(
                          "preferredWorkMode",
                          option.value === "" ? null : option.value,
                        )
                      }
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                        selected
                          ? "border-primary/40 bg-primary/10 text-primary shadow-sm"
                          : "border-border/75 bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {selected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Child Group: Salary Range Builder + Direct Field */}
            <div className="space-y-3 rounded-xl border border-border/70 bg-background/60 p-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="mb-0 text-xs font-semibold text-foreground">
                  Preferred salary range
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Quick range builder or type directly below
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-4">
                <select
                  aria-label="Salary currency"
                  value={salaryCurrency}
                  onChange={(e) => {
                    setSalaryCurrency(e.target.value);
                    applySalaryHelper(e.target.value, salaryMin, salaryMax, salaryCycle);
                  }}
                  className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none"
                >
                  {["USD", "BDT", "EUR", "GBP"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={salaryMin}
                  placeholder="Min (e.g. 90k)"
                  onChange={(e) => {
                    setSalaryMin(e.target.value);
                    applySalaryHelper(salaryCurrency, e.target.value, salaryMax, salaryCycle);
                  }}
                  className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none"
                />
                <input
                  type="text"
                  value={salaryMax}
                  placeholder="Max (e.g. 120k)"
                  onChange={(e) => {
                    setSalaryMax(e.target.value);
                    applySalaryHelper(salaryCurrency, salaryMin, e.target.value, salaryCycle);
                  }}
                  className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none"
                />
                <select
                  aria-label="Salary cycle"
                  value={salaryCycle}
                  onChange={(e) => {
                    setSalaryCycle(e.target.value);
                    applySalaryHelper(salaryCurrency, salaryMin, salaryMax, e.target.value);
                  }}
                  className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none"
                >
                  <option value="yr">Per year</option>
                  <option value="mo">Per month</option>
                </select>
              </div>
              <ProfileField
                label="Formatted salary target"
                value={draft.preferredSalaryRange}
                placeholder="e.g. USD 90k - 120k / yr"
                onChange={(value) => setField("preferredSalaryRange", value)}
              />
            </div>
          </SettingsSubGroup>

          {showMentorFields && (
            <div className="space-y-5">
              <ProfileTagEditor
                title="Mentor Specialties"
                description="Primary areas where you guide mentees (e.g. Frontend Architecture, Resume Reviews)."
                value={specialtyInput}
                onValueChange={setSpecialtyInput}
                items={draft.mentorSpecialties ?? []}
                placeholder="Add specialty and press Enter"
                suggestions={["Resume Reviews", "System Design", "Career Transition", "Mock Interviews"]}
                onAdd={() => {
                  addTextItem("mentorSpecialties", specialtyInput);
                  setSpecialtyInput("");
                }}
                onQuickAdd={(item) => addTextItem("mentorSpecialties", item)}
                onRemove={(item) => removeTextItem("mentorSpecialties", item)}
              />
              <ProfileTagEditor
                title="Mentor Domain Expertise"
                description="Specific stacks, leadership tracks, or industries you mentor in."
                value={expertiseInput}
                onValueChange={setExpertiseInput}
                items={draft.mentorExpertise ?? []}
                placeholder="Add expertise domain and press Enter"
                suggestions={["Engineering Leadership", "SaaS Product", "Data & Analytics", "Full-Stack Web"]}
                onAdd={() => {
                  addTextItem("mentorExpertise", expertiseInput);
                  setExpertiseInput("");
                }}
                onQuickAdd={(item) => addTextItem("mentorExpertise", item)}
                onRemove={(item) => removeTextItem("mentorExpertise", item)}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SKILLS & LANGUAGES */}
      {activeTab === "skills" && (
        <div className="space-y-5">
          <ProfileTagEditor
            title="Core Skills"
            description="Displayed on your portfolio and factored into job & roadmap skill gap scoring."
            value={skillInput}
            onValueChange={setSkillInput}
            items={draft.profileSkills ?? []}
            placeholder="Add skill, e.g. React or SQL (press Enter)"
            suggestions={skillSuggestions}
            onAdd={() => {
              addTextItem("profileSkills", skillInput);
              setSkillInput("");
            }}
            onQuickAdd={(item) => addTextItem("profileSkills", item)}
            onRemove={(item) => removeTextItem("profileSkills", item)}
          />

          <ProfileTagEditor
            title="Languages"
            description="Spoken or working proficiency languages visible on your profile."
            value={languageInput}
            onValueChange={setLanguageInput}
            items={draft.languages ?? []}
            placeholder="Add language, e.g. English (press Enter)"
            suggestions={languageSuggestions}
            onAdd={() => {
              addTextItem("languages", languageInput);
              setLanguageInput("");
            }}
            onQuickAdd={(item) => addTextItem("languages", item)}
            onRemove={(item) => removeTextItem("languages", item)}
          />
        </div>
      )}

      {/* TAB 4: EDUCATION, CERTIFICATIONS & PROJECTS */}
      {activeTab === "credentials" && (
        <div className="space-y-5">
          <StructuredRecordEditor
            title="Education"
            description="Academic degrees, bootcamps, coursework, and graduation dates."
            items={draft.education ?? []}
            fields={educationFields}
            emptyLabel="No education entries added yet."
            onAdd={(value) => addRecord("education", value)}
            onUpdate={(index, value) => updateRecord("education", index, value)}
            onRemove={(index) => removeRecord("education", index)}
          />

          <StructuredRecordEditor
            title="Certifications"
            description="Verified credentials, issuing bodies, credential IDs, and verification links."
            items={draft.profileCertifications ?? []}
            fields={certificationFields}
            emptyLabel="No certifications added yet."
            onAdd={(value) => addRecord("profileCertifications", value)}
            onUpdate={(index, value) =>
              updateRecord("profileCertifications", index, value)
            }
            onRemove={(index) => removeRecord("profileCertifications", index)}
          />

          <StructuredRecordEditor
            title="Projects"
            description="Portfolio builds with your role, timeline, stack, and measurable impact."
            items={draft.profileProjects ?? []}
            fields={projectFields}
            emptyLabel="No featured projects added yet."
            onAdd={(value) => addRecord("profileProjects", value)}
            onUpdate={(index, value) => updateRecord("profileProjects", index, value)}
            onRemove={(index) => removeRecord("profileProjects", index)}
          />
        </div>
      )}

      {/* TAB 5: LINKS & PRIVACY */}
      {activeTab === "links" && (
        <div className="space-y-5">
          <SettingsSubGroup
            title="Social & Portfolio Links"
            description="URLs automatically normalize to https:// when saved."
          >
            {profileSocialLinkKeys.map((key) => {
              const meta = socialLinkMetadata[key];
              const currentUrl = draft.socialLinks?.[key] ?? "";
              return (
                <ProfileField
                  key={key}
                  label={meta.label}
                  labelAction={
                    currentUrl.trim() ? (
                      <a
                        href={
                          /^https?:\/\//i.test(currentUrl)
                            ? currentUrl
                            : `https://${currentUrl}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        Test link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null
                  }
                  value={currentUrl}
                  placeholder={meta.placeholder}
                  hint={meta.hint}
                  onChange={(value) => setSocial(key, value)}
                />
              );
            })}
          </SettingsSubGroup>

          <SettingsSubGroup
            title="Portfolio Visibility & Privacy"
            description="Control what visitors see on your public Career Pilot profile."
          >
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-4">
              <div className="min-w-0">
                <p className="mb-0 text-sm font-semibold text-foreground">
                  Public profile
                </p>
                <p className="mb-0 mt-0.5 truncate text-xs text-muted-foreground">
                  {draft.username ? `/u/${draft.username}` : "Enable a shareable career link"}
                </p>
              </div>
              <SwitchControl
                checked={Boolean(draft.isPublicProfile)}
                onCheckedChange={() =>
                  setField("isPublicProfile", !draft.isPublicProfile)
                }
                label="Toggle public profile"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-4">
              <div className="min-w-0">
                <p className="mb-0 text-sm font-semibold text-foreground">
                  Show email publicly
                </p>
                <p className="mb-0 mt-0.5 truncate text-xs text-muted-foreground">
                  {draft.email ?? "Your account email"}
                </p>
              </div>
              <SwitchControl
                checked={Boolean(draft.showEmail)}
                onCheckedChange={() => setField("showEmail", !draft.showEmail)}
                label="Toggle public email visibility"
              />
            </div>
          </SettingsSubGroup>
        </div>
      )}

      {/* Sticky Save Action Bar */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/95 px-5 py-3.5 shadow-lg backdrop-blur">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-4 w-4 text-primary" />
          <span>Changes across all profile tabs are saved together.</span>
        </div>
        <Button
          type="button"
          className="h-10 rounded-xl px-5 text-xs font-semibold shadow-sm shadow-primary/20"
          onClick={handleSave}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="mr-1.5 h-3.5 w-3.5" />
          )}
          {updateMutation.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
