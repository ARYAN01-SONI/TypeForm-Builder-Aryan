"use client";

import {
  Check,
  ChevronDown,
  Download,
  Filter,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { FormListItem } from "@/types/api";

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  source: string;
  origin: "form" | "manual" | "csv";
  list: string;
  createdAt: string;
}

export function ContactsTab({
  userEmail,
  forms,
}: {
  userEmail: string;
  forms: FormListItem[] | undefined;
}) {
  const storageKey = `formflow-contacts-${userEmail}`;
  const listsKey = `formflow-contact-lists-${userEmail}`;

  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [lists, setLists] = useState<string[]>(["VIP Leads", "Newsletter"]);
  const [selectedList, setSelectedList] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [originFilter, setOriginFilter] = useState<"all" | "form" | "manual" | "csv">("all");
  const [syncing, setSyncing] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [newListOpen, setNewListOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState<"permissions" | "settings" | null>(null);
  const [autoSyncForms, setAutoSyncForms] = useState(true);
  const [requireConsent, setRequireConsent] = useState(true);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newListName, setNewListName] = useState("");
  const [addListTarget, setAddListTarget] = useState("All contacts");

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setContacts(JSON.parse(saved) as ContactRecord[]);
      const savedLists = localStorage.getItem(listsKey);
      if (savedLists) setLists(JSON.parse(savedLists) as string[]);
    } catch {
      // ignore
    }
  }, [storageKey, listsKey]);

  const persistContacts = (next: ContactRecord[]) => {
    setContacts(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistLists = (next: string[]) => {
    setLists(next);
    try {
      localStorage.setItem(listsKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddContact = (e: FormEvent) => {
    e.preventDefault();
    const email = newEmail.trim().toLowerCase();
    const name = newName.trim() || email.split("@")[0] || "Contact";
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (contacts.some((c) => c.email === email)) {
      toast.error("A contact with this email already exists.");
      return;
    }
    const record: ContactRecord = {
      id: `c-${Date.now()}`,
      name,
      email,
      source: "Added manually",
      origin: "manual",
      list: addListTarget === "All contacts" ? "General" : addListTarget,
      createdAt: new Date().toISOString(),
    };
    persistContacts([record, ...contacts]);
    setNewName("");
    setNewEmail("");
    setAddOpen(false);
    toast.success(`Added ${name} to contacts`);
  };

  const handleSyncFromForms = async () => {
    if (!forms?.length) {
      toast.info("Create and collect responses on a form first to sync contacts.");
      return;
    }
    setSyncing(true);
    try {
      const existing = new Set(contacts.map((c) => c.email));
      const discovered: ContactRecord[] = [];

      for (const form of forms) {
        if (!form.response_count) continue;
        try {
          const [detail, resPage] = await Promise.all([
            api.get("/forms/{form_id}", { path: { form_id: form.id } }),
            api.get("/forms/{form_id}/responses", {
              path: { form_id: form.id },
              query: { page: 1, page_size: 100 },
            }),
          ]);
          const emailQIds = new Set(
            detail.questions.filter((q) => q.type === "email").map((q) => q.id),
          );
          const nameQIds = new Set(
            detail.questions
              .filter(
                (q) =>
                  q.type === "short_text" &&
                  q.title.toLowerCase().includes("name"),
              )
              .map((q) => q.id),
          );

          for (const resp of resPage.items) {
            let foundEmail = "";
            let foundName = "";
            for (const ans of resp.answers) {
              const val = typeof ans.value === "string" ? ans.value.trim() : "";
              if (!val) continue;
              if (emailQIds.has(ans.question_id) || val.includes("@")) {
                if (val.includes("@")) foundEmail = val.toLowerCase();
              } else if (nameQIds.has(ans.question_id)) {
                foundName = val;
              }
            }
            if (foundEmail && !existing.has(foundEmail)) {
              existing.add(foundEmail);
              discovered.push({
                id: `c-${resp.id}`,
                name: foundName || foundEmail.split("@")[0] || "Respondent",
                email: foundEmail,
                source: `Form: ${form.title}`,
                origin: "form",
                list: "Form Respondents",
                createdAt: resp.submitted_at ?? resp.started_at,
              });
            }
          }
        } catch {
          // continue syncing other forms
        }
      }

      if (discovered.length > 0) {
        persistContacts([...discovered, ...contacts]);
        toast.success(`Synced ${discovered.length} new contact(s) from your forms!`);
      } else {
        toast.info("No new email respondents found across your forms yet.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleImportCsv = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const existing = new Set(contacts.map((c) => c.email));
      const imported: ContactRecord[] = [];
      for (const line of lines) {
        const parts = line.split(",").map((p) => p.replace(/^["']|["']$/g, "").trim());
        const emailPart = parts.find((p) => p.includes("@"));
        if (!emailPart) continue;
        const email = emailPart.toLowerCase();
        if (existing.has(email)) continue;
        existing.add(email);
        const namePart = parts.find((p) => p && !p.includes("@")) || email.split("@")[0] || "Contact";
        imported.push({
          id: `c-csv-${Date.now()}-${imported.length}`,
          name: namePart,
          email,
          source: `CSV: ${file.name}`,
          origin: "csv",
          list: "Imported",
          createdAt: new Date().toISOString(),
        });
      }
      if (imported.length > 0) {
        persistContacts([...imported, ...contacts]);
        toast.success(`Imported ${imported.length} contact(s)`);
      } else {
        toast.error("No new valid email addresses found in CSV.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleExportCsv = () => {
    if (!contacts.length) {
      toast.info("No contacts to export yet.");
      return;
    }
    const rows = [
      ["Name", "Email", "Source", "List", "Created At"].join(","),
      ...contacts.map((c) =>
        [c.name, c.email, c.source, c.list, c.createdAt]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(","),
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formflow-contacts.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Contacts exported as CSV");
  };

  const needle = search.trim().toLowerCase();
  const filtered = contacts.filter((c) => {
    if (selectedList !== "all" && c.list !== selectedList) return false;
    if (originFilter !== "all" && c.origin !== originFilter) return false;
    if (
      needle &&
      !c.name.toLowerCase().includes(needle) &&
      !c.email.toLowerCase().includes(needle) &&
      !c.source.toLowerCase().includes(needle)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      {/* Hidden CSV Input */}
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleImportCsv}
        className="hidden"
      />

      {/* Left Contacts Sidebar matching Typeform */}
      <aside className="flex w-full shrink-0 flex-col justify-between rounded-2xl border border-[#E5E5E5] bg-white p-4 lg:w-60">
        <div className="space-y-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setAddOpen(true)}
            className="h-9 w-full justify-center gap-2 rounded-lg border border-[#E5E5E5] bg-white text-xs font-semibold text-[#191919] hover:bg-[#F5F5F5]"
          >
            <UserPlus className="size-3.5" /> Add contact
          </Button>

          <div className="pt-1">
            <div className="flex items-center justify-between px-1 text-xs font-medium text-[#525252]">
              <span className="flex items-center gap-1.5">
                <Users className="size-3.5" /> Contact lists
              </span>
              <button
                type="button"
                onClick={() => setNewListOpen(true)}
                aria-label="Create contact list"
                className="grid size-6 place-items-center rounded hover:bg-[#F5F5F5]"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <div className="mt-2 space-y-1">
              <button
                type="button"
                onClick={() => setSelectedList("all")}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition",
                  selectedList === "all"
                    ? "bg-[#F2F2F2] font-semibold text-[#191919]"
                    : "text-[#525252] hover:bg-[#F7F7F7]",
                )}
              >
                <span>All contacts</span>
                <span className="text-[11px] text-[#737373]">{contacts.length}</span>
              </button>
              {lists.map((listName) => {
                const count = contacts.filter((c) => c.list === listName).length;
                return (
                  <button
                    key={listName}
                    type="button"
                    onClick={() => setSelectedList(listName)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition",
                      selectedList === listName
                        ? "bg-[#F2F2F2] font-semibold text-[#191919]"
                        : "text-[#525252] hover:bg-[#F7F7F7]",
                    )}
                  >
                    <span className="truncate">{listName}</span>
                    <span className="text-[11px] text-[#737373]">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-1 border-t border-[#EFEFEF] pt-3">
          <button
            type="button"
            onClick={() => setSettingsOpen("permissions")}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#525252] transition hover:bg-[#F5F5F5] hover:text-[#191919]"
          >
            <Lock className="size-3.5" /> Contact permissions
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen("settings")}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#525252] transition hover:bg-[#F5F5F5] hover:text-[#191919]"
          >
            <Settings className="size-3.5" /> Contact settings
          </button>
        </div>
      </aside>

      {/* Main Contacts Panel */}
      <div className="flex-1 rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">
            {selectedList === "all" ? "All contacts" : selectedList}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-[#525252]">
            <Users className="size-3.5" /> Public
          </span>
        </div>

        {/* Toolbar: Search, Filter, Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#737373]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts"
                className="h-9 border-[#E5E5E5] bg-white pl-8 text-xs"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#191919] hover:bg-[#F5F5F5]"
                >
                  <Filter className="size-3.5 text-[#737373]" />
                  {originFilter === "all"
                    ? "Filter"
                    : originFilter === "form"
                      ? "From Forms"
                      : originFilter === "csv"
                        ? "CSV Imported"
                        : "Manual"}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40 p-1">
                {(
                  [
                    { id: "all", label: "All sources" },
                    { id: "form", label: "From Forms" },
                    { id: "manual", label: "Added manually" },
                    { id: "csv", label: "CSV Imported" },
                  ] as const
                ).map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onSelect={() => setOriginFilter(item.id)}
                    className="flex items-center justify-between text-xs"
                  >
                    {item.label}
                    {originFilter === item.id && <Check className="size-3.5" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#262627] px-3.5 text-xs font-semibold text-white transition hover:bg-[#3A3A3C]"
              >
                Actions <ChevronDown className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 p-1">
              <DropdownMenuItem
                onSelect={() => void handleSyncFromForms()}
                className="flex items-center gap-2 text-xs"
              >
                <RefreshCw className="size-3.5" /> Sync from forms
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => fileRef.current?.click()}
                className="flex items-center gap-2 text-xs"
              >
                <Upload className="size-3.5" /> Import CSV
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={handleExportCsv}
                className="flex items-center gap-2 text-xs"
              >
                <Download className="size-3.5" /> Export CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Empty State or Contacts Table */}
        {filtered.length === 0 ? (
          <div className="mt-6 flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-[#EFEFEF] bg-[#FAFAFA]/60 px-6 py-12 text-center">
            <h3 className="text-lg font-medium text-[#191919]">
              {contacts.length === 0
                ? "Ready to build your contact list?"
                : "No contacts match your filter"}
            </h3>
            <p className="mt-1.5 text-xs text-[#737373]">
              {contacts.length === 0
                ? "Create contacts automatically from forms."
                : "Try clearing your search or switching lists."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSyncFromForms()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3.5 text-xs font-medium text-[#191919] shadow-2xs transition hover:bg-[#F5F5F5] disabled:opacity-50"
              >
                <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
                {syncing ? "Syncing…" : "Sync from forms"}
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3.5 text-xs font-medium text-[#191919] shadow-2xs transition hover:bg-[#F5F5F5]"
              >
                <Download className="size-3.5" /> Import contacts
              </button>
            </div>
            <p className="mt-3 text-xs text-[#737373]">
              Or,{" "}
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="font-medium text-[#191919] underline underline-offset-2 hover:text-[#0445AF]"
              >
                add individually.
              </button>
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-[#EFEFEF]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[#737373]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="px-4 py-2.5 font-medium">List</th>
                  <th className="px-4 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F2F2]">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#191919] text-[11px] font-semibold text-white">
                          {c.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-medium text-[#191919]">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#525252]">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3 text-[#8A8A8A]" /> {c.email}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#737373]">{c.source}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#F2F2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#404040]">
                        {c.list}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          persistContacts(contacts.filter((x) => x.id !== c.id));
                          toast.success("Contact removed");
                        }}
                        aria-label={`Remove ${c.name}`}
                        className="inline-flex size-7 items-center justify-center rounded-md text-[#737373] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Contact Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleAddContact}
            className="relative w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5]"
            >
              <X className="size-4" />
            </button>
            <h3 className="text-lg font-semibold">Add contact</h3>
            <p className="mt-1 text-xs text-[#737373]">
              Add a respondent or lead directly to your workspace contact list.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Full name</label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Palak Sharma"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Email address *</label>
                <Input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="palak@company.com"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">List</label>
                <select
                  value={addListTarget}
                  onChange={(e) => setAddListTarget(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-2.5 text-xs outline-none"
                >
                  <option value="All contacts">General</option>
                  {lists.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#262627] text-white hover:bg-[#3A3A3C]">
                Save contact
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Create List Modal */}
      {newListOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newListName.trim();
              if (!clean) return;
              if (!lists.includes(clean)) {
                persistLists([...lists, clean]);
              }
              setSelectedList(clean);
              setNewListName("");
              setNewListOpen(false);
              toast.success(`Created list "${clean}"`);
            }}
            className="relative w-full max-w-sm rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-semibold">New contact list</h3>
            <Input
              autoFocus
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g. Beta Signups"
              className="mt-3 h-9 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setNewListOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#262627] text-white">
                Create list
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Contact Permissions / Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSettingsOpen(null)}
              className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5]"
            >
              <X className="size-4" />
            </button>
            <h3 className="text-lg font-semibold">
              {settingsOpen === "permissions" ? "Contact permissions" : "Contact settings"}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <label className="flex items-center justify-between rounded-xl border border-[#EFEFEF] p-3">
                <div>
                  <p className="font-semibold">Auto-sync form respondents</p>
                  <p className="text-[#737373]">Capture emails from published forms</p>
                </div>
                <input
                  type="checkbox"
                  checked={autoSyncForms}
                  onChange={(e) => setAutoSyncForms(e.target.checked)}
                  className="size-4 accent-[#191919]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-[#EFEFEF] p-3">
                <div>
                  <p className="font-semibold">Require GDPR consent</p>
                  <p className="text-[#737373]">Only store contacts with explicit opt-in</p>
                </div>
                <input
                  type="checkbox"
                  checked={requireConsent}
                  onChange={(e) => setRequireConsent(e.target.checked)}
                  className="size-4 accent-[#191919]"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                onClick={() => {
                  setSettingsOpen(null);
                  toast.success("Contact preferences saved");
                }}
                className="bg-[#262627] text-white"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
