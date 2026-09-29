import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSpot, getSpot, updateSpot } from "@/api/spots";
import { listExplorers } from "@/api/explorers";
import { getCategories } from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { categoryLabel } from "@/lib/format";
import { hasPermission, isFenaExplorer } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";
import { SPOT_CATEGORIES, SPOT_STATUSES, PRICE_RANGES } from "./constants";
import {
  defaultSpotFormValues,
  formValuesToPayload,
  spotToFormValues,
  type SpotFormValues,
} from "./spotFormUtils";
import { ChipInput } from "./components/ChipInput";
import { SpotHoursEditor } from "./components/SpotHoursEditor";
import { SpotImagesManager } from "./components/SpotImagesManager";

const schema = z.object({
  title: z.string().min(1, "Required"),
  description: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  address: z.string().min(1, "Required"),
  priceRange: z.string().min(1, "Required"),
  lat: z.string().optional(),
  lng: z.string().optional(),
  bestTime: z.string().optional(),
  tags: z.array(z.string()),
  features: z.array(z.string()),
  website: z.string().optional(),
  instagram: z.string().optional(),
  facebook: z.string().optional(),
  twitter: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  status: z.enum(["pending", "approved", "rejected"]),
  hours: z.record(z.tuple([z.number(), z.number()]).nullable().optional()),
  discoveredBy: z.string().optional(),
});

export function SpotEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const authUser = useAuthStore((s) => s.user);
  const canApprove = hasPermission(authUser, "spots.approve");
  const canWrite = hasPermission(authUser, "spots.write");
  const explorer = isFenaExplorer(authUser);
  const canAssignExplorer = canWrite && !explorer;

  const [explorerQuery, setExplorerQuery] = useState("");
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const explorersQ = useQuery({
    queryKey: ["explorers", explorerQuery],
    queryFn: () => listExplorers(explorerQuery),
    enabled: canAssignExplorer,
  });
  const spotQ = useQuery({ queryKey: ["spot", id], queryFn: () => getSpot(id!), enabled: isEdit });
  const catsQ = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getCategories,
    staleTime: 1000 * 60 * 5,
  });
  const categoryOptions = (() => {
    const fromApi = catsQ.data?.filter((c) => c.active).map((c) => ({ slug: c.slug, label: c.label })) ?? [];
    if (fromApi.length) return fromApi;
    return SPOT_CATEGORIES.map((c) => ({ slug: c, label: categoryLabel(c) }));
  })();

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors },
  } = useForm<SpotFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultSpotFormValues(),
  });

  useEffect(() => {
    if (spotQ.data) {
      reset(spotToFormValues(spotQ.data));
      setExistingImages(spotQ.data.images ?? []);
      setNewFiles([]);
    }
  }, [spotQ.data, reset]);

  const mutation = useMutation({
    mutationFn: (values: SpotFormValues) => {
      const payload = formValuesToPayload(
        explorer ? { ...values, discoveredBy: authUser?.id ?? "" } : values,
        {
          includeStatus: isEdit && canApprove,
          includeCredit: true,
          keptImages: isEdit ? existingImages : undefined,
        },
      );
      return isEdit
        ? updateSpot(id!, payload, newFiles.length ? newFiles : undefined)
        : createSpot(payload, newFiles.length ? newFiles : undefined);
    },
    onSuccess: (spot) => {
      toast(isEdit ? "Spot updated" : "Spot created");
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["spot", id] });
      navigate(`/spots/${spot.id}`);
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  if (isEdit && spotQ.isLoading) {
    return (
      <>
        <Topbar crumbs={[{ label: "Spots" }, { label: "Edit", bold: true }]} showSearch={false} />
        <MainScroll>
          <CardSkeleton rows={6} />
        </MainScroll>
      </>
    );
  }

  const status = watch("status");
  const locked =
    explorer &&
    isEdit &&
    !!spotQ.data &&
    spotQ.data.createdBy !== authUser?.id &&
    spotQ.data.discoveredBy !== authUser?.id;

  return (
    <>
      <Topbar crumbs={[{ label: "Spots" }, { label: isEdit ? "Edit spot" : "New spot", bold: true }]} showSearch={false} />
      <MainScroll>
        <PageHead
          title={isEdit ? "Edit spot" : "Create a spot"}
          sub="Full catalog editor — all Prisma fields, image management, hours, and moderation controls."
        >
          <button type="button" className="btn sm" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn primary sm"
            disabled={mutation.isPending || !canWrite || locked}
            onClick={handleSubmit((v) => mutation.mutate(v))}
          >
            {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Create spot"}
          </button>
        </PageHead>

        {!canWrite && (
          <div className="card pad" style={{ marginBottom: 16, borderColor: "var(--warn)" }}>
            <p style={{ fontSize: 13 }}>You need <span className="mono">spots.write</span> to save spot changes.</p>
          </div>
        )}
        {locked && (
          <div className="card pad" style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 13, margin: 0 }}>
              You can edit places you listed or that were credited to you.
            </p>
          </div>
        )}

        <form
          className="grid"
          style={{ gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "start" }}
          onSubmit={handleSubmit((v) => mutation.mutate(v))}
        >
          <div className="col" style={{ gap: 16 }}>
            <div className="card pad">
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>Basics</h3>
              <Field label="Title" error={errors.title?.message}>
                <input className="input" {...register("title")} placeholder="Bole Rooftop Garden" />
              </Field>
              <Field label="Description" error={errors.description?.message}>
                <textarea className="input" rows={4} {...register("description")} placeholder="What makes this place special…" />
              </Field>
              <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                <Field label="Category" error={errors.category?.message} style={{ flex: 1 }}>
                  <select className="input" {...register("category")}>
                    {categoryOptions.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Price range" error={errors.priceRange?.message} style={{ flex: 1 }}>
                  <select className="input" {...register("priceRange")}>
                    {PRICE_RANGES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              {isEdit && canApprove && (
                <Field label="Listing status">
                  <select className="input" {...register("status")}>
                    {SPOT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {status === "rejected" && (
                    <p className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
                      Use the spots list or detail page to send a rejection notification with reason.
                    </p>
                  )}
                </Field>
              )}
              <Field label="Address" error={errors.address?.message}>
                <input className="input" {...register("address")} placeholder="Bole Rd, above Edna Mall" />
              </Field>
              {explorer ? (
                <Field label="Credit">
                  <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                    Credited to you. Followers are notified when this place goes live. Your public profile is what people see on the spot.
                  </p>
                </Field>
              ) : canAssignExplorer ? (
                <Field label="Credit a Fena Explorer">
                  <input
                    className="input"
                    value={explorerQuery}
                    onChange={(e) => setExplorerQuery(e.target.value)}
                    placeholder="Search explorers by name"
                    style={{ marginBottom: 8 }}
                  />
                  <select className="input" {...register("discoveredBy")}>
                    <option value="">Fena editor — no public profile</option>
                    {spotQ.data?.discoverer &&
                    !(explorersQ.data ?? []).some((person) => person.id === spotQ.data?.discoverer?.id) ? (
                      <option value={spotQ.data.discoverer.id}>{spotQ.data.discoverer.name}</option>
                    ) : null}
                    {(explorersQ.data ?? []).map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name}
                        {person.username ? ` · @${person.username}` : ""}
                        {person.homeCity ? ` · ${person.homeCity}` : ""}
                      </option>
                    ))}
                  </select>
                  <p className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
                    Leave this as Fena editor when staff listed the place and nobody should be shown as the discoverer.
                  </p>
                </Field>
              ) : null}
              <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                <Field label="Latitude" style={{ flex: 1 }}>
                  <input className="input" {...register("lat")} placeholder="9.0108" inputMode="decimal" />
                </Field>
                <Field label="Longitude" style={{ flex: 1 }}>
                  <input className="input" {...register("lng")} placeholder="38.7613" inputMode="decimal" />
                </Field>
              </div>
              <Field label="Best time to visit">
                <input className="input" {...register("bestTime")} placeholder="Evenings after 6pm" />
              </Field>
            </div>

            <div className="card pad">
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>Tags & features</h3>
              <Controller
                name="tags"
                control={control}
                render={({ field }) => (
                  <ChipInput
                    label="Tags"
                    hint="Mood and vibe labels used in Explore matching."
                    values={field.value}
                    onChange={field.onChange}
                    placeholder="cozy, lamplit, view"
                  />
                )}
              />
              <Controller
                name="features"
                control={control}
                render={({ field }) => (
                  <ChipInput
                    label="Features"
                    hint="Amenities and practical details."
                    values={field.value}
                    onChange={field.onChange}
                    placeholder="wifi, outdoor seating"
                  />
                )}
              />
            </div>
          </div>

          <div className="col" style={{ gap: 16 }}>
            <div className="card pad">
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>Socials & contact</h3>
              <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                <Field label="Website" style={{ flex: 1 }}>
                  <input className="input" {...register("website")} placeholder="https://…" />
                </Field>
                <Field label="Instagram" style={{ flex: 1 }}>
                  <input className="input" {...register("instagram")} placeholder="https://instagram.com/…" />
                </Field>
              </div>
              <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                <Field label="Facebook" style={{ flex: 1 }}>
                  <input className="input" {...register("facebook")} placeholder="https://facebook.com/…" />
                </Field>
                <Field label="Twitter / X" style={{ flex: 1 }}>
                  <input className="input" {...register("twitter")} placeholder="https://x.com/…" />
                </Field>
              </div>
              <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                <Field label="Phone" style={{ flex: 1 }}>
                  <input className="input" {...register("phone")} placeholder="+251…" />
                </Field>
                <Field label="Email" style={{ flex: 1 }}>
                  <input className="input" {...register("email")} placeholder="hello@spot.et" />
                </Field>
              </div>
            </div>

            <div className="card pad">
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>Opening hours</h3>
              <Controller
                name="hours"
                control={control}
                render={({ field }) => (
                  <SpotHoursEditor value={field.value} onChange={field.onChange} />
                )}
              />
            </div>

            <div className="card pad">
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>Images</h3>
              <SpotImagesManager
                existingImages={existingImages}
                onExistingChange={setExistingImages}
                newFiles={newFiles}
                onNewFilesChange={setNewFiles}
              />
            </div>
          </div>
        </form>
      </MainScroll>
    </>
  );
}

function Field({
  label,
  error,
  children,
  style,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div style={{ marginBottom: 14, ...style }}>
      <label className="field-label">{label}</label>
      {children}
      {error && (
        <div style={{ color: "var(--danger)", fontSize: 11.5, marginTop: 5 }}>{error}</div>
      )}
    </div>
  );
}
