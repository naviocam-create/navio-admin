"use client";

import React, { useRef, useState, useEffect } from "react";
import axiosInstance from "@/lib/axiosInstance";
import {
  BaseModal,
  TextInput,
  Textarea,
  SelectInput,
  ToggleSwitch,
  Button,
} from "@/Components/ui";
import { Upload, X } from "lucide-react";

export const ANNOUNCEMENT_CATEGORIES = [
  { value: "company_update", label: "Company Update" },
  { value: "new_service", label: "New Service" },
  { value: "promotion", label: "Promotion" },
  { value: "customer_announcement", label: "Customer Announcement" },
];

export function toDateInputValue(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export const EMPTY_FORM = {
  title: "",
  content: "",
  category: "",
  image_url: "",
  is_published: true,
  published_at: toDateInputValue(new Date()),
  expires_at: "",
};

export default function AnnouncementFormModal({
  isOpen,
  onClose,
  editing,
  onSuccess,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [imagePreview, setImagePreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title ?? "",
        content: editing.content ?? "",
        category: editing.category ?? "",
        image_url: editing.image_url ?? "",
        is_published: editing.is_published ?? true,
        published_at: toDateInputValue(editing.published_at),
        expires_at: toDateInputValue(editing.expires_at),
      });
      setImagePreview(editing.image_url ?? "");
    } else {
      setForm(EMPTY_FORM);
      setImagePreview("");
    }
    setFormError("");
  }, [editing, isOpen]);

  const handleField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await axiosInstance.post("/user/fileupload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = data?.data?.file ?? data?.file ?? "";
      setForm((f) => ({ ...f, image_url: url }));
    } catch {
      setFormError("Image upload failed. You can paste a direct URL instead.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setFormError("Title is required");
    if (!form.content.trim()) return setFormError("Content is required");
    if (!form.category) return setFormError("Category is required");

    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        category: form.category,
        image_url: form.image_url.trim() || undefined,
        is_published: form.is_published,
        published_at: form.published_at || undefined,
        expires_at: form.expires_at || null,
      };

      if (editing) {
        await axiosInstance.patch(`/announcements/${editing._id}`, payload);
      } else {
        await axiosInstance.post("/announcements", payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to save announcement");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? "Edit Announcement" : "New Announcement"}
      subtitle="Publish broadcasts, customer updates and campaign promos"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={submitting || uploading}
          >
            {editing ? "Save Changes" : "Create Announcement"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600">
            {formError}
          </div>
        )}

        <TextInput
          label="Title"
          required
          placeholder="e.g. Navio Holiday Service Expansion"
          value={form.title}
          onChange={(e) => handleField("title", e.target.value)}
        />

        <SelectInput
          label="Category"
          required
          placeholder="Select category"
          value={form.category}
          onChange={(e) => handleField("category", e.target.value)}
          options={ANNOUNCEMENT_CATEGORIES}
        />

        <Textarea
          label="Content"
          required
          rows={4}
          placeholder="Write the full announcement message here..."
          value={form.content}
          onChange={(e) => handleField("content", e.target.value)}
        />

        {/* Image Attachment */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-800">
            Header Image <span className="text-xs font-normal text-gray-400">(optional)</span>
          </label>
          <div className="flex items-start gap-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative flex h-24 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 transition-colors hover:border-[#0BBF5C] hover:bg-emerald-50/20"
            >
              {imagePreview || form.image_url ? (
                <>
                  <img
                    src={imagePreview || form.image_url}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImagePreview("");
                      handleField("image_url", "");
                    }}
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-1 text-gray-400">
                  <Upload className="h-5 w-5" />
                  <span className="text-[10px] font-medium">Upload</span>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Uploading..." : "Choose File"}
              </Button>
              <TextInput
                placeholder="Or paste direct image URL (https://...)"
                value={form.image_url}
                onChange={(e) => {
                  handleField("image_url", e.target.value);
                  setImagePreview(e.target.value);
                }}
              />
            </div>
          </div>
        </div>

        {/* Dates & Publish toggle */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-800">
              Publish Date
            </label>
            <input
              type="date"
              value={form.published_at}
              onChange={(e) => handleField("published_at", e.target.value)}
              className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none focus:border-[#0BBF5C] focus:bg-white focus:ring-2 focus:ring-[#0BBF5C]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-800">
              Expiration Date <span className="text-xs font-normal text-gray-400">(optional)</span>
            </label>
            <input
              type="date"
              value={form.expires_at}
              onChange={(e) => handleField("expires_at", e.target.value)}
              className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none focus:border-[#0BBF5C] focus:bg-white focus:ring-2 focus:ring-[#0BBF5C]/20"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 p-3.5">
          <div>
            <p className="text-sm font-semibold text-gray-900">Publish Immediately</p>
            <p className="text-xs text-gray-500">Make visible to users right away</p>
          </div>
          <ToggleSwitch
            checked={form.is_published}
            onChange={(checked) => handleField("is_published", checked)}
          />
        </div>
      </form>
    </BaseModal>
  );
}
