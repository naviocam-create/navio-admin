"use client";

import { useLanguage } from "@/hooks/use-language";
import React, { useState, useEffect } from "react";
import {
  BaseModal,
  TextInput,
  SelectInput,
  JoditEditor,
  Button,
} from "@/Components/ui";
import { FileText, Save, CheckCircle2, Globe } from "lucide-react";
import { toast } from "react-toastify";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active (Published on Website)" },
  { value: "DRAFT", label: "Draft (Hidden from Public)" },
  { value: "ARCHIVED", label: "Archived (Discontinued)" },
];

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function PolicyFormModal({
  isOpen,
  onClose,
  initialData = null,
  onSubmit,
  isSubmitting = false,
}) {
  const { t } = useLanguage();
  const isEdit = Boolean(initialData?._id);

  const [activeLang, setActiveLang] = useState("en"); // "en" | "fr"
  const [formData, setFormData] = useState({
    title: "",
    title_fr: "",
    slug: "",
    status: "ACTIVE",
    summary: "",
    summary_fr: "",
    content: "",
    content_fr: "",
  });

  const [autoSlug, setAutoSlug] = useState(true);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || "",
        title_fr: initialData.title_fr || "",
        slug: initialData.slug || "",
        status: initialData.status || "ACTIVE",
        summary: initialData.summary || "",
        summary_fr: initialData.summary_fr || "",
        content: initialData.content || "",
        content_fr: initialData.content_fr || "",
      });
      setAutoSlug(false);
    } else {
      setFormData({
        title: "",
        title_fr: "",
        slug: "",
        status: "ACTIVE",
        summary: "",
        summary_fr: "",
        content: "",
        content_fr: "",
      });
      setAutoSlug(true);
    }
    setActiveLang("en");
  }, [initialData, isOpen]);

  const handleTitleChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      ...(autoSlug ? { slug: slugify(val) } : {}),
    }));
  };

  const handleSlugChange = (val) => {
    setAutoSlug(false);
    setFormData((prev) => ({ ...prev, slug: slugify(val) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setActiveLang("en");
      toast.error("Please enter a policy name/title in English");
      return;
    }
    if (!formData.content.trim()) {
      setActiveLang("en");
      toast.error("English policy content cannot be empty.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      title_fr: (formData.title_fr || "").trim(),
      slug: formData.slug.trim() || slugify(formData.title),
      type: formData.title.trim(),
      status: formData.status,
      summary: (formData.summary || "").trim(),
      summary_fr: (formData.summary_fr || "").trim(),
      content: formData.content,
      content_fr: formData.content_fr || "",
    };

    if (onSubmit) {
      onSubmit(payload);
    }
  };

  const hasEnContent = Boolean(formData.title?.trim() && formData.content?.trim());
  const hasFrContent = Boolean(formData.title_fr?.trim() && formData.content_fr?.trim());

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? t("Edit Policy: {name}", { name: initialData.title }) : "Create New Policy Document"}
      subtitle={
        isEdit
          ? "Update legal terms in English and French using rich text editor"
          : "Add dynamic legal policies, terms of service, or agreements in English & French"
      }
      icon={FileText}
      maxWidth="max-w-5xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Globe className="h-4 w-4 text-emerald-600" />
            <span>Languages:</span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                hasEnContent ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
              }`}
            >
              EN {hasEnContent ? "✓" : ""}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                hasFrContent ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-700"
              }`}
            >
              FR {hasFrContent ? "✓" : "(Optional)"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="policy-editor-form"
              variant="primary"
              loading={isSubmitting}
              icon={Save}
            >
              {isEdit ? "Save Changes" : "Create Policy"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="policy-editor-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Common Settings: Slug & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 bg-gray-50/70 p-4 rounded-xl border border-gray-100">
          <div>
            <TextInput
              label="URL Slug"
              required
              placeholder="e.g. terms-and-conditions"
              value={formData.slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              helperText="URL: website.com/policy/slug or /terms"
            />
          </div>

          <div>
            <SelectInput
              label="Publication Status"
              value={formData.status}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              options={STATUS_OPTIONS}
            />
          </div>
        </div>

        {/* Bilingual Tabs: English vs French */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveLang("en")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeLang === "en"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <span className="text-base leading-none">🇬🇧</span>
              <span>English Version</span>
              {hasEnContent && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveLang("fr")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeLang === "fr"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <span className="text-base leading-none">🇫🇷</span>
              <span>Version Française</span>
              {hasFrContent ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200 shrink-0" />
              ) : (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                  Add French
                </span>
              )}
            </button>
          </div>

          <span className="text-xs text-gray-400 hidden sm:inline">
            {activeLang === "en"
              ? "Editing English fields (Default)"
              : "Édition des champs français"}
          </span>
        </div>

        {/* Tab Content: English */}
        {activeLang === "en" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <TextInput
              label="Policy Name / Title (English)"
              required
              placeholder="e.g. Terms & Conditions, Privacy Policy, Refund Policy"
              value={formData.title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />

            <TextInput
              label="Short Summary / Intro (English - Optional)"
              placeholder="Brief summary explaining what this policy covers in English..."
              value={formData.summary}
              onChange={(e) => setFormData((prev) => ({ ...prev, summary: e.target.value }))}
            />

            <div className="space-y-1.5 pt-1">
              <label className="text-sm font-medium text-gray-800 flex items-center justify-between">
                <span>
                  Policy Body Content (English Rich Text) <span className="text-rose-500">*</span>
                </span>
                <span className="text-xs font-normal text-gray-400">
                  Supports headings (H2, H3), lists, tables, bold, and links
                </span>
              </label>
              <JoditEditor
                value={formData.content}
                onChange={(newContent) =>
                  setFormData((prev) => ({ ...prev, content: newContent }))
                }
                placeholder="Type your policy sections, rules, terms, or privacy clauses in English..."
                minHeight={320}
              />
            </div>
          </div>
        )}

        {/* Tab Content: French */}
        {activeLang === "fr" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <TextInput
              label="Nom / Titre du document (Français)"
              placeholder="ex. Conditions Générales d'Utilisation, Politique de Confidentialité"
              value={formData.title_fr}
              onChange={(e) => setFormData((prev) => ({ ...prev, title_fr: e.target.value }))}
            />

            <TextInput
              label="Résumé / Introduction (Français - Facultatif)"
              placeholder="Bref résumé expliquant ce que couvre cette politique en français..."
              value={formData.summary_fr}
              onChange={(e) => setFormData((prev) => ({ ...prev, summary_fr: e.target.value }))}
            />

            <div className="space-y-1.5 pt-1">
              <label className="text-sm font-medium text-gray-800 flex items-center justify-between">
                <span>Contenu du document (Français Rich Text)</span>
                <span className="text-xs font-normal text-gray-400">
                  Prise en charge des titres (H2, H3), listes, tableaux, gras et liens
                </span>
              </label>
              <JoditEditor
                value={formData.content_fr}
                onChange={(newContent) =>
                  setFormData((prev) => ({ ...prev, content_fr: newContent }))
                }
                placeholder="Rédigez les clauses, règles ou termes de la politique en français ici..."
                minHeight={320}
              />
            </div>
          </div>
        )}
      </form>
    </BaseModal>
  );
}

export default PolicyFormModal;
