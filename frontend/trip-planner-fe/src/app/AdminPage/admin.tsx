import {
  useEffect,
  useMemo,
  useState,
  type ElementType,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Copy,
  FilePenLine,
  Globe2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import MainLayout from "@/layouts/main-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/DateInput/date-input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createAdminTemplate,
  deleteAdminTemplate,
  getAdminTemplates,
  updateAdminTemplate,
  type AdminTemplatePayload,
} from "@/api/admin.api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useTripImage } from "@/hooks/useTripImage";
import type { Trip } from "@/types/trip";

const emptyForm: AdminTemplatePayload = {
  name: "",
  destination: "",
  startDate: "",
  endDate: "",
  description: "",
  coverImageUrl: "",
  published: false,
  featured: false,
};

export default function Admin() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useCurrentUser();
  const [templates, setTemplates] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [form, setForm] = useState<AdminTemplatePayload>(emptyForm);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "ADMIN";

  useEffect(() => {
    // Non-admins never see the templates list, so its loading state only matters here.
    if (!userLoading && isAdmin) {
      loadTemplates();
    }
  }, [userLoading, isAdmin]);

  const stats = useMemo(() => {
    return {
      total: templates.length,
      published: templates.filter((trip) => trip.published).length,
      featured: templates.filter((trip) => trip.featured).length,
      copies: templates.reduce((sum, trip) => sum + trip.copyCount, 0),
    };
  }, [templates]);

  async function loadTemplates() {
    setLoading(true);
    setError(null);

    try {
      setTemplates(await getAdminTemplates());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load templates.");
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingTrip(null);
    setForm(emptyForm);
    setEditorOpen(true);
  }

  function openEdit(trip: Trip) {
    setEditingTrip(trip);
    setForm({
      name: trip.name,
      destination: trip.destination,
      startDate: trip.startDate ?? "",
      endDate: trip.endDate ?? "",
      description: trip.description ?? "",
      coverImageUrl: trip.coverImageUrl ?? "",
      published: trip.published,
      featured: trip.featured,
    });
    setEditorOpen(true);
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim() || !form.destination.trim() || !form.startDate || !form.endDate) {
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      ...form,
      name: form.name.trim(),
      destination: form.destination.trim(),
      description: form.description?.trim() || undefined,
      coverImageUrl: form.coverImageUrl?.trim() || undefined,
      featured: form.published && form.featured,
    };

    try {
      if (editingTrip) {
        await updateAdminTemplate(editingTrip.id, payload);
        setEditorOpen(false);
        await loadTemplates();
      } else {
        const created = await createAdminTemplate(payload);
        setEditorOpen(false);
        navigate(`/trip/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this template.");
    } finally {
      setSaving(false);
    }
  }

  async function removeTemplate(trip: Trip) {
    if (!window.confirm(`Delete “${trip.name}”? This cannot be undone.`)) {
      return;
    }

    try {
      await deleteAdminTemplate(trip.id);
      await loadTemplates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this template.");
    }
  }

  if (userLoading) {
    return <MainLayout>Loading admin studio…</MainLayout>;
  }

  if (!isAdmin) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-2xl rounded-3xl bg-brand-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-semibold text-brand-deep">Admin access only</h1>
          <p className="mt-2 text-sm text-brand-ink">
            This page is only available to TripPlanner administrators.
          </p>
          <Button
            onClick={() => navigate("/home")}
            className="mt-6 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            Back home
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-[1500px]">
        <section className="overflow-hidden rounded-[2rem] bg-brand-teal p-7 text-brand-white shadow-lg sm:p-9">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                Admin studio
              </p>
              <h1 className="mt-2 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
                Build trips worth copying.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-brand-mint sm:text-base">
                Create curated TripPlanner templates, build the itinerary in the normal trip workspace,
                then publish them to Home when they are ready.
              </p>
            </div>

            <Button
              onClick={openCreate}
              className="h-12 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
            >
              <Plus className="size-4" />
              New template
            </Button>
          </div>
        </section>

        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <AdminStat label="Templates" value={stats.total} />
          <AdminStat label="Published" value={stats.published} />
          <AdminStat label="Featured" value={stats.featured} />
          <AdminStat label="Total copies" value={stats.copies} />
        </section>

        <section className="mt-10">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
              Template library
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
              Curated trips
            </h2>
            <p className="mt-2 text-sm text-brand-ink">
              Drafts stay private. Published templates appear in public discovery and can be copied.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 rounded-3xl bg-brand-white/45 p-8 text-brand-ink">
              Loading templates…
            </div>
          ) : templates.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-brand-teal/15 bg-brand-white/40 px-6 py-14 text-center">
              <Sparkles className="mx-auto size-8 text-brand-teal" />
              <h3 className="mt-4 text-xl font-semibold text-brand-deep">No templates yet</h3>
              <p className="mt-1 text-sm text-brand-ink">
                Create your first curated trip, then add activities in the trip workspace.
              </p>
              <Button
                onClick={openCreate}
                className="mt-5 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                <Plus className="size-4" />
                Create template
              </Button>
            </div>
          ) : (
            <div className="stagger mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((trip) => (
                <TemplateCard
                  key={trip.id}
                  trip={trip}
                  onEdit={() => openEdit(trip)}
                  onOpen={() => navigate(`/trip/${trip.id}`)}
                  onDelete={() => removeTemplate(trip)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-0 bg-brand-white text-brand-deep sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {editingTrip ? "Edit template" : "Create template"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={saveTemplate} className="mt-2 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Template title *">
                <Input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Tokyo in 5 Days"
                  className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
                />
              </Field>

              <Field label="Destination *">
                <Input
                  value={form.destination}
                  onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
                  placeholder="Tokyo, Japan"
                  className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
                />
              </Field>

              <Field label="Template start date *">
                <DateInput
                  value={form.startDate}
                  onChange={(startDate) => setForm((current) => ({ ...current, startDate }))}
                  className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
                />
              </Field>

              <Field label="Template end date *">
                <DateInput
                  min={form.startDate || undefined}
                  value={form.endDate}
                  onChange={(endDate) => setForm((current) => ({ ...current, endDate }))}
                  className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
                />
              </Field>
            </div>

            <Field label="Cover image URL">
              <Input
                value={form.coverImageUrl ?? ""}
                onChange={(event) => setForm((current) => ({ ...current, coverImageUrl: event.target.value }))}
                placeholder="https://..."
                className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
              />
            </Field>

            <Field label="Travel guide description">
              <textarea
                value={form.description ?? ""}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="A short introduction to the trip, who it is for, and what makes the itinerary special."
                rows={5}
                className="w-full resize-none rounded-2xl border border-brand-teal/20 bg-brand-white px-4 py-3 text-sm text-brand-deep outline-none focus:border-brand-teal/50 focus:ring-4 focus:ring-brand-yellow/20"
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleCard
                checked={form.published}
                onChange={(checked) =>
                  setForm((current) => ({
                    ...current,
                    published: checked,
                    featured: checked ? current.featured : false,
                  }))
                }
                icon={Globe2}
                title="Published"
                description="Show this template in public discovery."
              />

              <ToggleCard
                checked={form.featured}
                disabled={!form.published}
                onChange={(checked) => setForm((current) => ({ ...current, featured: checked }))}
                icon={Sparkles}
                title="Featured"
                description="Prioritise it on the Home page."
              />
            </div>

            <p className="rounded-2xl bg-brand-mint/25 px-4 py-3 text-sm leading-6 text-brand-ink">
              Template dates are used to organise the itinerary. When a user copies the trip,
              every activity shifts to the new start date automatically.
            </p>

            <div className="flex justify-end gap-3 border-t border-brand-teal/10 pt-5">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditorOpen(false)}
                className="rounded-full text-brand-teal"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  saving ||
                  !form.name.trim() ||
                  !form.destination.trim() ||
                  !form.startDate ||
                  !form.endDate ||
                  form.endDate < form.startDate
                }
                className="rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                {saving ? "Saving…" : editingTrip ? "Save changes" : "Create & build itinerary"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

function AdminStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl bg-brand-teal p-5 text-brand-white shadow-sm">
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-brand-mint">{label}</p>
    </div>
  );
}

function TemplateCard({
  trip,
  onEdit,
  onOpen,
  onDelete,
}: {
  trip: Trip;
  onEdit: () => void;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const image = useTripImage(trip.destination, trip.name, trip.coverImageUrl);

  return (
    <article className="overflow-hidden rounded-3xl bg-brand-white shadow-sm">
      <div className="relative aspect-[16/9] overflow-hidden bg-brand-teal">
        {image.src && (
          <img
            src={image.src}
            onError={image.onError}
            alt={trip.destination}
            className="h-full w-full object-cover animate-in fade-in"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/65 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span
            className={
              trip.published
                ? "rounded-full bg-brand-mint px-3 py-1.5 text-xs font-semibold text-brand-deep"
                : "rounded-full bg-brand-white/95 px-3 py-1.5 text-xs font-semibold text-brand-deep"
            }
          >
            {trip.published ? "Published" : "Draft"}
          </span>
          {trip.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-3 py-1.5 text-xs font-semibold text-brand-deep">
              <Sparkles className="size-3.5" /> Featured
            </span>
          )}
        </div>
      </div>

      <div className="p-5">
        <h3 className="text-xl font-semibold tracking-tight text-brand-deep">{trip.name}</h3>
        <p className="mt-1 text-sm text-brand-ink">{trip.destination}</p>

        <div className="mt-4 flex items-center gap-4 text-xs text-brand-ink">
          <span className="flex items-center gap-1.5">
            <Copy className="size-3.5" />
            {trip.copyCount} {trip.copyCount === 1 ? "copy" : "copies"}
          </span>
          <span>{tripDays(trip)} days</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-brand-teal/10 pt-4">
          <Button
            onClick={onOpen}
            className="rounded-full bg-brand-teal text-brand-white hover:bg-brand-teal/90"
          >
            <ArrowUpRight className="size-4" /> Open builder
          </Button>
          <Button
            variant="outline"
            onClick={onEdit}
            className="rounded-full border-brand-teal/20 text-brand-teal"
          >
            <FilePenLine className="size-4" /> Edit details
          </Button>
        </div>

        <button
          type="button"
          onClick={onDelete}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold text-brand-danger transition hover:bg-brand-coral/10"
        >
          <Trash2 className="size-3.5" /> Delete template
        </button>
      </div>
    </article>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-brand-deep">{label}</span>
      {children}
    </label>
  );
}

function ToggleCard({
  checked,
  disabled = false,
  onChange,
  icon: Icon,
  title,
  description,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  icon: ElementType;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={
        checked
          ? "flex items-start gap-3 rounded-2xl border border-brand-teal bg-brand-mint/30 p-4 text-left"
          : "flex items-start gap-3 rounded-2xl border border-brand-teal/15 bg-brand-white p-4 text-left disabled:cursor-not-allowed disabled:opacity-45"
      }
    >
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-teal text-brand-white">
        <Icon className="size-4" />
      </div>
      <div>
        <p className="font-semibold text-brand-deep">{title}</p>
        <p className="mt-1 text-xs leading-5 text-brand-ink">{description}</p>
      </div>
    </button>
  );
}

function tripDays(trip: Trip) {
  if (!trip.startDate || !trip.endDate) return 0;
  const start = new Date(`${trip.startDate}T00:00:00`);
  const end = new Date(`${trip.endDate}T00:00:00`);
  return Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
}
