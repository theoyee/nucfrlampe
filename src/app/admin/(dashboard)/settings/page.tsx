"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";

interface SettingItem {
  id: number;
  key: string;
  value: string;
  groupName: string;
  label: string;
  description: string;
}

const GROUP_LABELS: Record<string, string> = {
  contact: "Contact Information",
  social: "Official Social Channels",
  footer: "Footer",
  general: "General",
};

export default function AdminSettingsPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<SettingItem[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: SettingItem[] }>("/api/admin/settings/");
      setItems(res.items || []);
      const map: Record<string, string> = {};
      for (const s of res.items || []) {
        map[s.key] = s.value;
      }
      setValues(map);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load settings.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const grouped = useMemo(() => {
    const map = new Map<string, SettingItem[]>();
    for (const item of items) {
      const list = map.get(item.groupName) ?? [];
      list.push(item);
      map.set(item.groupName, list);
    }
    return Array.from(map.entries());
  }, [items]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch("/api/admin/settings/", {
        method: "PATCH",
        body: JSON.stringify({
          settings: items.map((s) => ({
            key: s.key,
            value: (values[s.key] ?? "").trim(),
          })),
        }),
      });
      notify("Site settings saved and public cache refreshed.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-card border border-rule bg-white" />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-forest">
            Site Settings
          </h2>
          <p className="text-sm text-muted">
            Update verified contact details, social links, and footer text. Blank
            fields keep the website’s safe default state.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-5 py-2 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {grouped.map(([group, groupItems]) => (
        <section
          key={group}
          className="rounded-card border border-rule bg-white p-6"
        >
          <h3 className="mb-4 font-display text-base font-bold text-forest">
            {GROUP_LABELS[group] || group}
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {groupItems.map((setting) => (
              <div
                key={setting.key}
                className={
                  setting.key === "office_address" ? "md:col-span-2" : undefined
                }
              >
                <label
                  htmlFor={`setting-${setting.key}`}
                  className="mb-1 block text-xs font-semibold text-forest"
                >
                  {setting.label}
                </label>
                <input
                  id={`setting-${setting.key}`}
                  type={setting.key.startsWith("social_") ? "url" : "text"}
                  value={values[setting.key] ?? ""}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      [setting.key]: e.target.value,
                    }))
                  }
                  placeholder={
                    setting.key.startsWith("social_") ? "https://..." : "Not set"
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                />
                {setting.description ? (
                  <p className="mt-1 text-[11px] text-muted">
                    {setting.description}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ))}
    </form>
  );
}
