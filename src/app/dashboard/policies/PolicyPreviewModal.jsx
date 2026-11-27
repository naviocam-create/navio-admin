"use client";

import React, { useState } from "react";
import { BaseModal, Button } from "@/Components/ui";
import { ShieldCheck, Eye, ExternalLink, Globe } from "lucide-react";
import moment from "moment";

export function PolicyPreviewModal({ isOpen, onClose, policy }) {
  const [previewLang, setPreviewLang] = useState("en");

  if (!policy) return null;

  const isFr = previewLang === "fr";
  const title = (isFr && policy.title_fr) || policy.title || "Policy Preview";
  const summary = isFr ? policy.summary_fr || policy.summary : policy.summary;
  const content = isFr
    ? policy.content_fr || "<p class='text-amber-600 italic'>Aucun contenu en français renseigné pour le moment.</p>"
    : policy.content || "<p>No content provided yet.</p>";

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={`URL Slug: /${policy.slug}`}
      badge={policy.status || "ACTIVE"}
      icon={Eye}
      maxWidth="max-w-4xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-gray-500">
            Last Updated: {moment(policy.updatedAt).format("MMM DD, YYYY hh:mm A")}
          </span>
          <Button variant="secondary" onClick={onClose}>
            Close Preview
          </Button>
        </div>
      }
    >
      <div className="space-y-4 max-h-[65vh] overflow-y-auto px-1 pr-3">
        {/* Language Preview Switcher */}
        <div className="flex items-center justify-between bg-gray-50 p-2.5 rounded-xl border border-gray-200">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-semibold text-gray-700">Preview Language:</span>
          </div>

          <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-gray-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setPreviewLang("en")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold transition-all ${
                previewLang === "en"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>🇬🇧 English</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewLang("fr")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold transition-all ${
                previewLang === "fr"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>🇫🇷 Français</span>
              {policy.content_fr ? (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
              ) : null}
            </button>
          </div>
        </div>

        {summary && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 text-xs text-emerald-800 leading-relaxed">
            <span className="font-bold block mb-1">
              {isFr ? "Résumé exécutif :" : "Executive Summary:"}
            </span>
            {summary}
          </div>
        )}

        <div
          className="editor-preview prose prose-slate max-w-none text-sm leading-relaxed text-gray-700 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-gray-900 [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-gray-900 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_li]:mb-1 [&_strong]:text-gray-900"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </div>
    </BaseModal>
  );
}

export default PolicyPreviewModal;
