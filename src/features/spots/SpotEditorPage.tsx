import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSpot, getSpot, updateSpot, type SpotPayload } from "@/api/spots";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";

// Backend createSpotSchema only allows these categories.
const CREATE_CATEGORIES = ["photo_spot", "activity", "gallery", "workspace", "restaurant"] as const;
const ALL_CATEGORIES = [
  ...CREATE_CATEGORIES,
  "art", "sports", "entertainment", "nature", "culture", "nightlife",
] as const;
const PRICE = ["free", "low", "medium", "high"] as const;

const schema = z.object({
  title: z.string().min(1, "Required"),
  description: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  address: z.string().min(1, "Required"),
  priceRange: z.string().min(1, "Required"),
  lat: z.string().optional(),
  lng: z.string().optional(),
  bestTime: z.string().optional(),
  tags: z.string().optional(),
  features: z.string().optional(),
  website: z.string().optional(),
  instagram: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function SpotEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);

  const spotQ = useQuery({ queryKey: ["spot", id], queryFn: () => getSpot(id!), enabled: isEdit });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { priceRange: "low", category: "photo_spot" } });

  useEffect(() => {
    if (spotQ.data) {
      const s = spotQ.data;
      reset({
        title: s.title,
        description: s.description,
        category: s.category,
        address: s.address,
        priceRange: s.priceRange,
        lat: s.lat?.toString() ?? "",
        lng: s.lng?.toString() ?? "",
        bestTime: s.bestTime ?? "",
        tags: s.tags?.join(", ") ?? "",
        features: s.features?.join(", ") ?? "",
        website: s.website ?? "",
        instagram: s.instagram ?? "",
        phone: s.phone ?? "",
        email: s.email ?? "",
      });
    }
  }, [spotQ.data, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload: SpotPayload = {
        title: values.title,
        description: values.description,
        category: values.category,
        address: values.address,
        priceRange: values.priceRange,
        ...(values.lat ? { lat: Number(values.lat) } : {}),
        ...(values.lng ? { lng: Number(values.lng) } : {}),
        ...(values.bestTime ? { bestTime: values.bestTime } : {}),
        ...(values.tags ? { tags: values.tags.split(",").map((t) => t.trim()).filter(Boolean) } : {}),
        ...(values.features ? { features: values.features.split(",").map((t) => t.trim()).filter(Boolean) } : {}),
        ...(values.website ? { website: values.website } : {}),
        ...(values.instagram ? { instagram: values.instagram } : {}),
        ...(values.phone ? { phone: values.phone } : {}),
        ...(values.email ? { email: values.email } : {}),
      };
      return isEdit
        ? updateSpot(id!, payload, files)
        : createSpot(payload, files);
    },
    onSuccess: (spot) => {
      toast(isEdit ? "Spot updated" : "Spot created");
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["spot", id] });
      navigate(`/spots/${spot.id}`);
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const categories = isEdit ? ALL_CATEGORIES : CREATE_CATEGORIES;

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

  return (
    <>
      <Topbar crumbs={[{ label: "Spots" }, { label: isEdit ? "Edit spot" : "New spot", bold: true }]} showSearch={false} />
      <MainScroll>
        <PageHead
          title={isEdit ? "Edit spot" : "Create a spot"}
          sub="Mirror of the mobile submission wizard. Fields validate against the API schema."
        >
          <button className="btn sm" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn primary sm" disabled={mutation.isPending} onClick={handleSubmit((v) => mutation.mutate(v))}>
            {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Create spot"}
          </button>
        </PageHead>

        <form className="grid" style={{ gridTemplateColumns: "1fr", maxWidth: 760 }} onSubmit={handleSubmit((v) => mutation.mutate(v))}>
          <div className="card pad">
            <h3 style={{ fontSize: 15, marginBottom: 14 }}>Basics</h3>
            <Field label="Title" error={errors.title?.message}>
              <input className="input" {...register("title")} placeholder="Bole Rooftop Garden" />
            </Field>
            <Field label="Description" error={errors.description?.message}>
              <textarea className="input" rows={3} {...register("description")} placeholder="What makes this place special…" />
            </Field>
            <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
              <Field label="Category" error={errors.category?.message} style={{ flex: 1 }}>
                <select className="input" {...register("category")}>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Price range" error={errors.priceRange?.message} style={{ flex: 1 }}>
                <select className="input" {...register("priceRange")}>
                  {PRICE.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Address" error={errors.address?.message}>
              <input className="input" {...register("address")} placeholder="Bole Rd, above Edna Mall" />
            </Field>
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
            <Field label="Tags (comma separated)">
              <input className="input" {...register("tags")} placeholder="cozy, lamplit, view" />
            </Field>
            <Field label="Features (comma separated)">
              <input className="input" {...register("features")} placeholder="wifi, outdoor seating" />
            </Field>
          </div>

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
              <Field label="Phone" style={{ flex: 1 }}>
                <input className="input" {...register("phone")} placeholder="+251…" />
              </Field>
              <Field label="Email" style={{ flex: 1 }}>
                <input className="input" {...register("email")} placeholder="hello@spot.et" />
              </Field>
            </div>
          </div>

          <div className="card pad">
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Images</h3>
            <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
              Up to 5 photos, uploaded as multipart <span className="mono">images</span>.
            </p>
            <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 5))} />
            {files.length > 0 && (
              <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                {files.map((f, i) => (
                  <img key={i} className="thumb" src={URL.createObjectURL(f)} alt="" />
                ))}
              </div>
            )}
            {isEdit && spotQ.data?.images?.length ? (
              <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                {spotQ.data.images.map((src, i) => (
                  <img key={i} className="thumb" src={src} alt="" />
                ))}
              </div>
            ) : null}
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
