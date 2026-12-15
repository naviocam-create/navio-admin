"use client";

import { useLanguage } from "@/hooks/use-language";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CloudUpload,
  ArrowLeft,
  Plus,
  SquarePen,
  Tag,
  ListOrdered,
  Smartphone,
  ImageIcon,
  FileImage,
  Info,
  Images,
  Percent,
  BadgePercent,
  Sparkles,
  Lock,
  AlertCircle,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import Compressor from "compressorjs";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import {
  getRidesCarousel,
  updateRidesCarousel,
  uploadimage,
} from "@/redux/ridesCarouselAction";
import {
  PageHeader,
  Button,
  IconButton,
  EmptyState,
  TextInput,
  NumberInput,
  SelectInput,
} from "@/Components/ui";

const MAX_TITLE = 60;

export default function RidesCarousel() {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);
  const [carouselImg, setCarouselImg] = useState([]);

  // Common fields
  const [category, setCategory] = useState("banner"); // "banner" | "offer"
  const [singleImg, setSingleImg] = useState("");
  const [singleName, setSingleName] = useState("");
  const [singleCode, setSingleCode] = useState("");
  const [slot, setSlot] = useState(1);

  // Offer-specific fields
  const [offerType, setOfferType] = useState("percentage"); // "percentage" | "flat"
  const [offerValue, setOfferValue] = useState("");
  const [applyOn, setApplyOn] = useState("ONLY_FIRST_RIDE"); // "ONLY_FIRST_RIDE" | "AFTER_FIRST_RIDE" | "FIRST_N_RIDES" | "ALL_RIDES"
  const [firstNRidesCount, setFirstNRidesCount] = useState(5);
  const [afterFirstRideDiscount, setAfterFirstRideDiscount] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minRideAmount, setMinRideAmount] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [view, setView] = useState("list"); // "list" | "form"
  const [dragOver, setDragOver] = useState(false);
  const [filterCategory, setFilterCategory] = useState("ALL"); // "ALL" | "banner" | "offer"

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { ridesCarousel, loading } = useSelector((state) => state.ridesCarousel);

  const carouselDoc = Array.isArray(ridesCarousel) ? ridesCarousel[0] : ridesCarousel;
  const carouselId = carouselDoc?._id;

  // Option 1 Logic: Check if an active offer already claims ONLY_FIRST_RIDE
  const activeFirstRideOffer = useMemo(() => {
    return carouselImg.find((item, idx) => {
      if (editingItem !== null && idx === editingItem) return false;
      const isOffer = item.category === "offer" || (!item.category && Number(item.offerValue) > 0);
      const isFirstRide = (item.applyOn || "ONLY_FIRST_RIDE") === "ONLY_FIRST_RIDE";
      const isActive = item.isActive !== false;
      return isOffer && isFirstRide && isActive;
    });
  }, [carouselImg, editingItem]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getRidesCarousel());
  }, [isAuthenticated, router, dispatch]);

  useEffect(() => {
    setCarouselImg(Array.isArray(carouselDoc?.carousel) ? carouselDoc.carousel : []);
  }, [carouselDoc]);

  const persist = async (items) => {
    setIsLoading(true);
    try {
      await dispatch(
        updateRidesCarousel({
          ...(carouselId ? { id: carouselId } : {}),
          carousel: items,
        })
      );
      await dispatch(getRidesCarousel());
      return true;
    } catch (error) {
      console.error("Save failed", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const uploadCompressedImage = (compressedFile, originalFileName) => {
    const fileExtension = originalFileName.split(".").pop().toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "svg", "webp"];
    if (!allowedExtensions.includes(fileExtension)) {
      toast.error("Only JPG, PNG, SVG or WEBP files are allowed");
      return;
    }

    const formData = new FormData();
    formData.append("file", compressedFile, originalFileName);
    formData.append("image", compressedFile, originalFileName);

    setIsUploading(true);
    dispatch(uploadimage(formData))
      .then((res) => {
        const url =
          res?.data?.file ||
          res?.file ||
          res?.data?.image ||
          res?.image ||
          res?.data?.url ||
          res?.url;
        if (url) {
          setSingleImg(url);
          toast.success(category === "offer" ? "Offer banner uploaded" : "Banner uploaded");
        } else {
          toast.error("Upload succeeded but no URL was returned");
        }
      })
      .catch((err) => {
        toast.error(err?.message || "Image upload failed");
      })
      .finally(() => {
        setIsUploading(false);
      });
  };

  const handleImageFile = (file) => {
    if (!file) return;

    if (file.type === "image/svg+xml") {
      uploadCompressedImage(file, file.name);
      return;
    }

    new Compressor(file, {
      quality: 0.8,
      maxWidth: 1600,
      maxHeight: 1600,
      success(result) {
        uploadCompressedImage(result, file.name);
      },
      error(err) {
        console.warn("Compression failed, uploading original:", err.message);
        uploadCompressedImage(file, file.name);
      },
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleImageFile(file);
    } else {
      toast.error("Please drop an image file");
    }
  };

  const openAdd = () => {
    resetForm();
    setSlot(carouselImg.length + 1);
    setSingleCode("");
    if (activeFirstRideOffer) {
      setApplyOn("AFTER_FIRST_RIDE");
    } else {
      setApplyOn("ONLY_FIRST_RIDE");
    }
    setView("form");
  };

  const openEdit = (index) => {
    const target = carouselImg[index];
    if (!target) return;
    setEditingItem(index);
    setCategory(target.category || "banner");
    setSingleImg(target.image || "");
    setSingleName(target.name || "");
    setSingleCode(target.code || "");
    setOfferType(target.offerType || "percentage");
    setOfferValue(
      target.offerValue != null && target.offerValue !== 0 ? String(target.offerValue) : ""
    );
    setApplyOn(target.applyOn || "ONLY_FIRST_RIDE");
    setFirstNRidesCount(
      target.firstNRidesCount != null ? Number(target.firstNRidesCount) : 5
    );
    setAfterFirstRideDiscount(
      target.afterFirstRideDiscount != null && target.afterFirstRideDiscount !== 0
        ? String(target.afterFirstRideDiscount)
        : ""
    );
    setMaxDiscount(
      target.maxDiscount != null && target.maxDiscount !== 0
        ? String(target.maxDiscount)
        : ""
    );
    setMinRideAmount(
      target.minRideAmount != null && target.minRideAmount !== 0
        ? String(target.minRideAmount)
        : ""
    );
    setSlot(index + 1);
    setView("form");
  };

  const resetForm = () => {
    setCategory("banner");
    setSingleImg("");
    setSingleName("");
    setSingleCode("");
    setOfferType("percentage");
    setOfferValue("");
    setApplyOn(activeFirstRideOffer ? "AFTER_FIRST_RIDE" : "ONLY_FIRST_RIDE");
    setFirstNRidesCount(5);
    setAfterFirstRideDiscount("");
    setMaxDiscount("");
    setMinRideAmount("");
    setSlot(1);
    setEditingItem(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handlePublish = async (e) => {
    e.preventDefault();

    if (!singleImg) {
      toast.error("Please upload a banner image");
      return;
    }

    if (!singleName.trim()) {
      toast.error(category === "offer" ? "Please enter an offer title" : "Please enter a banner title");
      return;
    }

    if (category === "offer") {
      const numVal = Number(offerValue);
      if (offerValue === "" || isNaN(numVal) || numVal <= 0) {
        toast.error("Please enter a valid offer discount value");
        return;
      }
      if (offerType === "percentage" && numVal > 100) {
        toast.error("Percentage discount cannot exceed 100%");
        return;
      }
      if (applyOn === "ONLY_FIRST_RIDE" && activeFirstRideOffer) {
        toast.error(
          t("Only one First Ride offer can be active at a time. \"{name}\" is already active.", { name: activeFirstRideOffer.name })
        );
        return;
      }
      if (applyOn === "FIRST_N_RIDES" && (!firstNRidesCount || Number(firstNRidesCount) <= 0)) {
        toast.error("Please specify a valid number of rides (e.g. 5)");
        return;
      }
    }

    let finalCode = "";
    if (category === "offer") {
      finalCode = (singleCode || "").trim().toUpperCase().replace(/\s+/g, "");
      if (!finalCode) {
        finalCode = singleName.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
      }
    }

    const newItem = {
      image: singleImg,
      name: singleName.trim(),
      code: category === "offer" ? finalCode : "",
      category: category,
      offerType: category === "offer" ? offerType : "percentage",
      offerValue: category === "offer" ? Number(offerValue) || 0 : 0,
      applyOn: category === "offer" ? applyOn : "ONLY_FIRST_RIDE",
      firstNRidesCount:
        category === "offer" && applyOn === "FIRST_N_RIDES"
          ? Math.max(1, Number(firstNRidesCount) || 5)
          : 5,
      afterFirstRideDiscount:
        category === "offer" && afterFirstRideDiscount !== ""
          ? Number(afterFirstRideDiscount) || 0
          : 0,
      maxDiscount:
        category === "offer" && maxDiscount !== "" ? Number(maxDiscount) || 0 : 0,
      minRideAmount:
        category === "offer" && minRideAmount !== "" ? Number(minRideAmount) || 0 : 0,
      isActive: true,
    };

    const targetSlot = Math.min(
      Math.max(1, Number(slot) || 1),
      editingItem !== null ? carouselImg.length : carouselImg.length + 1
    );

    let nextList;
    if (editingItem !== null) {
      const copy = carouselImg.filter((_, i) => i !== editingItem);
      copy.splice(targetSlot - 1, 0, newItem);
      nextList = copy;
    } else {
      const copy = [...carouselImg];
      copy.splice(targetSlot - 1, 0, newItem);
      nextList = copy;
    }

    const ok = await persist(nextList);
    if (ok) {
      toast.success(
        editingItem !== null
          ? t("{type} updated", { type: t(category === "offer" ? "Offer" : "Banner") })
          : t("{type} published", { type: t(category === "offer" ? "Offer" : "Banner") })
      );
      resetForm();
      setView("list");
    }
  };

  const handleDeleteItem = (index) => {
    Swal.fire({
      title: "Delete this carousel item?",
      text: "It will be removed from the carousel straight away.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) persist(carouselImg.filter((_, i) => i !== index));
    });
  };

  const handleToggleCategory = async (index) => {
    const target = carouselImg[index];
    if (!target) return;
    const isCurrentlyOffer = target.category === "offer";
    const nextCategory = isCurrentlyOffer ? "banner" : "offer";

    let detectedVal = target.offerValue || 0;
    if (nextCategory === "offer" && detectedVal === 0) {
      const match = (target.name || "").match(/(\d+)%/);
      detectedVal = match ? Number(match[1]) : 20;
    }

    const otherActiveFirstRide = carouselImg.find(
      (item, i) =>
        i !== index &&
        item.category === "offer" &&
        (item.applyOn || "ONLY_FIRST_RIDE") === "ONLY_FIRST_RIDE" &&
        item.isActive !== false
    );
    let targetApplyOn = target.applyOn || "ONLY_FIRST_RIDE";
    if (nextCategory === "offer" && targetApplyOn === "ONLY_FIRST_RIDE" && otherActiveFirstRide) {
      targetApplyOn = "AFTER_FIRST_RIDE";
    }

    const updated = carouselImg.map((item, i) => {
      if (i !== index) return item;
      return {
        ...item,
        category: nextCategory,
        offerType: item.offerType || "percentage",
        offerValue: nextCategory === "offer" ? detectedVal : 0,
        applyOn: targetApplyOn,
        firstNRidesCount: item.firstNRidesCount || 5,
        isActive: true,
      };
    });

    const ok = await persist(updated);
    if (ok) {
      toast.success(
        nextCategory === "offer"
          ? "Converted to Ride Offer with discount details"
          : "Converted to Promotional Banner"
      );
    }
  };

  const filteredItems = carouselImg.filter((item) => {
    if (filterCategory === "ALL") return true;
    if (filterCategory === "offer") return item.category === "offer";
    return item.category !== "offer"; // "banner"
  });

  /* ───────────────────────────── list view ───────────────────────────── */
  if (view === "list") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Rides Carousel"
          description="Promotional banners and discount offers for the rides module, shown in slot order."
          actions={
            <Button variant="primary" icon={Plus} onClick={openAdd}>
              Add Carousel Item
            </Button>
          }
        />

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-gray-900">Current Items</h2>
              <span className="rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] font-medium text-gray-600">
                {carouselImg.length} total
              </span>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 p-1 text-xs">
              {[
                { key: "ALL", label: `All (${carouselImg.length})` },
                {
                  key: "banner",
                  label: `Banners (${carouselImg.filter((c) => c.category !== "offer").length})`,
                },
                {
                  key: "offer",
                  label: `Offers (${carouselImg.filter((c) => c.category === "offer").length})`,
                },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterCategory(key)}
                  className={`rounded-md px-3 py-1 font-medium transition-all ${
                    filterCategory === key
                      ? "bg-white text-gray-900 shadow-xs font-semibold"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading && !carouselImg.length ? (
            <div className="py-12 text-center text-sm text-gray-500">Loading carousel...</div>
          ) : carouselImg.length === 0 ? (
            <EmptyState
              icon={Images}
              title="No carousel items yet"
              description="Add your first promotional banner or discount offer to get started."
              action={
                <Button variant="primary" icon={Plus} onClick={openAdd}>
                  Add Carousel Item
                </Button>
              }
            />
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              No items matching category &quot;{filterCategory}&quot;.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => {
                const realIndex = carouselImg.indexOf(item);
                const isOffer = item.category === "offer";
                const isPercentage = item.offerType !== "flat";
                const offerLabel = isOffer
                  ? isPercentage
                    ? t("{value}% OFF", { value: item.offerValue || 0 })
                    : t("{value} FCFA OFF", { value: item.offerValue || 0 })
                  : null;

                const ruleLabel = isOffer
                  ? item.applyOn === "ONLY_FIRST_RIDE"
                    ? "Only 1st Ride"
                    : item.applyOn === "FIRST_N_RIDES"
                    ? `First ${item.firstNRidesCount || 5} Rides`
                    : item.applyOn === "AFTER_FIRST_RIDE"
                    ? "After 1st Ride"
                    : "All Rides"
                  : null;

                return (
                  <div
                    key={item._id || realIndex}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-md flex flex-col"
                  >
                    <div className="relative aspect-[2/1] bg-gray-100">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-gray-300" />
                      )}
                      <span className="absolute top-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-gray-700 shadow-sm">
                        Slot #{realIndex + 1}
                      </span>
                      {isOffer ? (
                        <span className="absolute top-2 right-2 rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[11px] font-black shadow-sm flex items-center gap-1">
                          <Percent className="h-3 w-3" /> {offerLabel}
                        </span>
                      ) : (
                        <span className="absolute top-2 right-2 rounded-md bg-slate-800/80 text-white px-2 py-0.5 text-[11px] font-semibold shadow-sm">
                          Banner
                        </span>
                      )}
                    </div>
                    <div className="flex-1 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                isOffer
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-gray-100 text-gray-600 border border-gray-200"
                              }`}
                            >
                              {isOffer ? "Offer" : "Banner"}
                            </span>
                            {ruleLabel && (
                              <span className="text-[11px] text-gray-500 font-medium truncate">
                                • {ruleLabel}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleCategory(realIndex)}
                            disabled={isLoading}
                            className="text-[11px] font-semibold text-[#0BBF5C] hover:text-[#09a650] hover:underline cursor-pointer shrink-0"
                            title={isOffer ? "Convert to Banner" : "Convert to Offer"}
                          >
                            {isOffer ? "Make Banner" : "Convert to Offer"}
                          </button>
                        </div>

                        <h4 className="mt-2 truncate text-sm font-bold text-gray-900">
                          {item.name || (isOffer ? "Untitled offer" : "Untitled banner")}
                        </h4>

                        {isOffer && (
                          <div className="mt-2.5 rounded-lg border border-emerald-100 bg-emerald-50/60 p-2.5 text-xs space-y-1">
                            <div className="flex items-center justify-between text-emerald-950 font-semibold">
                              <span>Promo Code:</span>
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-bold text-emerald-800">
                                {item.code || (item.name || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-emerald-950 font-semibold">
                              <span>Discount Value:</span>
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-700">
                                {offerLabel}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-gray-600">
                              <span>Applicable On:</span>
                              <span className="font-medium text-gray-800">{ruleLabel}</span>
                            </div>
                            {item.afterFirstRideDiscount > 0 && (
                              <div className="flex items-center justify-between text-gray-600">
                                <span>Subsequent Rides:</span>
                                <span className="font-medium text-gray-800">+{item.afterFirstRideDiscount}% OFF</span>
                              </div>
                            )}
                            {item.maxDiscount > 0 && (
                              <div className="flex items-center justify-between text-gray-600">
                                <span>Max Discount:</span>
                                <span className="font-medium text-gray-800">{item.maxDiscount} FCFA</span>
                              </div>
                            )}
                            {item.minRideAmount > 0 && (
                              <div className="flex items-center justify-between text-gray-600">
                                <span>Min. Ride Fare:</span>
                                <span className="font-medium text-gray-800">{item.minRideAmount} FCFA</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                        <span className="text-xs text-gray-400">
                          Display Slot #{realIndex + 1}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <IconButton
                            variant="edit"
                            title="Edit"
                            disabled={isLoading}
                            onClick={() => openEdit(realIndex)}
                          />
                          <IconButton
                            variant="delete"
                            title="Delete"
                            disabled={isLoading}
                            onClick={() => handleDeleteItem(realIndex)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ───────────────────────────── form view ───────────────────────────── */
  const isEditing = editingItem !== null;
  const maxSlot = isEditing ? carouselImg.length : carouselImg.length + 1;
  const isOffer = category === "offer";

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isEditing
            ? t("Edit {type}", { type: t(isOffer ? "Offer" : "Banner") })
            : t("Add New {type}", { type: t(isOffer ? "Offer" : "Banner") })
        }
        description="Configure promotional carousel banners or ride discount offers for the mobile rides module."
        actions={
          <Button
            variant="primary"
            icon={ArrowLeft}
            onClick={() => {
              resetForm();
              setView("list");
            }}
          >
            Back to Carousel List
          </Button>
        }
      />

      <form
        onSubmit={handlePublish}
        className="space-y-7 rounded-2xl border border-gray-200 bg-white px-8 py-8 shadow-sm"
      >
        {/* Category Selector */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Carousel Item Category <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setCategory("banner")}
              className={`flex items-start gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                category === "banner"
                  ? "border-[#0BBF5C] bg-emerald-50/40 ring-2 ring-[#0BBF5C]/20 shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  category === "banner"
                    ? "border-emerald-200 bg-emerald-100 text-[#0BBF5C]"
                    : "border-gray-200 bg-gray-100 text-gray-600"
                }`}
              >
                <ImageIcon className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 text-sm">Banner</span>
                  {category === "banner" && (
                    <span className="rounded-full bg-[#0BBF5C] px-2 py-0.5 text-[10px] font-bold text-white">
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                  Image banner with title for general announcements, marketing, or app updates.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory("offer");
                if (applyOn === "ONLY_FIRST_RIDE" && activeFirstRideOffer) {
                  setApplyOn("AFTER_FIRST_RIDE");
                }
              }}
              className={`flex items-start gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                category === "offer"
                  ? "border-[#0BBF5C] bg-emerald-50/40 ring-2 ring-[#0BBF5C]/20 shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  category === "offer"
                    ? "border-emerald-200 bg-emerald-100 text-[#0BBF5C]"
                    : "border-gray-200 bg-gray-100 text-gray-600"
                }`}
              >
                <Percent className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 text-sm">Offer / Discount</span>
                  {category === "offer" && (
                    <span className="rounded-full bg-[#0BBF5C] px-2 py-0.5 text-[10px] font-bold text-white">
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                  Configurable discount rule (flat / percentage off, first ride, first 5 rides, or subsequent rides).
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Banner Graphic & Asset Upload */}
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                {isOffer ? "Offer Graphic & Banner Asset" : "Banner Graphic & Asset"}{" "}
                <span className="text-rose-500">*</span>
              </h2>
              <p className="mt-0.5 text-sm text-gray-500">
                High-resolution PNG, JPG, WEBP, or SVG. Recommended aspect ratio 2:1 (e.g., 1200x600).
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors lg:col-span-2 ${
                dragOver
                  ? "border-[#0BBF5C] bg-emerald-50/40"
                  : "border-gray-300 bg-gray-50/60 hover:border-[#0BBF5C]/60 hover:bg-emerald-50/20"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => handleImageFile(e.target.files?.[0])}
              />

              {isUploading ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-[#0BBF5C]" />
                  <p className="text-sm font-medium text-gray-700">Compressing &amp; uploading...</p>
                </div>
              ) : singleImg ? (
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={singleImg}
                    alt="Uploaded banner"
                    className="max-h-40 max-w-full rounded-lg object-contain shadow-sm"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <FileImage className="h-4 w-4" /> Click or drop to replace image
                  </span>
                </div>
              ) : (
                <>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-gray-500 shadow-sm border border-gray-100">
                    <CloudUpload className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-gray-800">
                    Drop your banner here, or{" "}
                    <span className="text-emerald-700 underline">browse</span>
                  </p>
                  <p className="mt-1 text-xs text-gray-400">PNG, JPG, WEBP, or SVG up to 10MB</p>
                </>
              )}
            </div>

            {/* Mobile preview tile */}
            <div className="flex flex-col justify-between rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <Smartphone className="h-4 w-4 text-emerald-600" />
                In-app preview
              </div>
              <div className="my-3 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm">
                <div className="relative aspect-[2/1] bg-gray-100">
                  {singleImg ? (
                    <img src={singleImg} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                      No banner selected
                    </div>
                  )}
                  {isOffer && offerValue && Number(offerValue) > 0 && (
                    <span className="absolute top-2 right-2 rounded-md bg-[#0BBF5C] text-white px-2 py-0.5 text-xs font-black shadow-md">
                      {offerType === "percentage"
                        ? t("{value}% OFF", { value: offerValue })
                        : t("{value} FCFA OFF", { value: offerValue })}
                    </span>
                  )}
                </div>
                <div className="truncate px-3 py-2 text-xs font-medium text-gray-800">
                  {singleName || (isOffer ? "Offer title preview" : "Banner title preview")}
                </div>
                {isOffer && (
                  <div className="px-3 pb-2 flex items-center justify-between gap-1 text-[10px]">
                    <span className="text-emerald-700 font-semibold truncate">
                      {applyOn === "ONLY_FIRST_RIDE"
                        ? "• Valid on 1st ride only"
                        : applyOn === "FIRST_N_RIDES"
                        ? t("• Valid on first {count} rides", { count: firstNRidesCount || 5 })
                        : applyOn === "AFTER_FIRST_RIDE"
                        ? "• Valid on rides after 1st ride"
                        : "• Valid on all rides"}
                    </span>
                    {(singleCode || singleName) && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-800 shrink-0">
                        Code: {(singleCode || singleName || "OFFER").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12)}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-gray-500">Preview approximates card placement on rider homescreen.</p>
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="max-w-xl">
          <TextInput
            label={isOffer ? "Offer Title / Campaign Name" : "Banner Title / Internal Identifier"}
            icon={isOffer ? Sparkles : Tag}
            required
            value={singleName}
            maxLength={MAX_TITLE}
            onChange={(e) => setSingleName(e.target.value)}
            placeholder={
              isOffer
                ? "e.g., Welcome Ride Pass 30% Off"
                : "e.g., CityCenter Commute Pass 25% Off"
            }
            helperText={
              isOffer
                ? "Heading shown to riders on the offer card and promotional carousel."
                : "Shown as the banner's label in this list and the preview."
            }
          />
        </div>

        {/* Offer-specific configuration */}
        {isOffer && (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-6 space-y-6">
            <div className="flex items-center gap-2 border-b border-emerald-100 pb-3">
              <BadgePercent className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                Offer &amp; Discount Configuration
              </h3>
            </div>

            {/* Promo / Coupon Code */}
            <div className="max-w-md">
              <TextInput
                label="Promo / Coupon Code (What riders type to apply)"
                icon={Tag}
                value={singleCode}
                maxLength={24}
                onChange={(e) => setSingleCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                placeholder={
                  singleName
                    ? singleName.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14) || "e.g., WELCOME15"
                    : "e.g., WELCOME15, FIRST50"
                }
                helperText="Promo code riders type in the mobile app during ride booking to apply this offer. If left blank, one is generated automatically from the title."
              />
            </div>

            {/* Discount Type & Value */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Discount Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOfferType("percentage")}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                      offerType === "percentage"
                        ? "border-[#0BBF5C] bg-[#0BBF5C] text-white shadow-xs"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <Percent className="h-4 w-4" /> Percentage (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferType("flat")}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                      offerType === "flat"
                        ? "border-[#0BBF5C] bg-[#0BBF5C] text-white shadow-xs"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <Tag className="h-4 w-4" /> Flat Amount (FCFA)
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-gray-500">
                  {offerType === "percentage"
                    ? "Deducts a percentage from the calculated ride fare (default)."
                    : "Deducts a fixed monetary amount in FCFA."}
                </p>
              </div>

              <div>
                <NumberInput
                  label={t("Offer Discount Value ({unit})", { unit: offerType === "percentage" ? "%" : "FCFA" })}
                  required
                  min={1}
                  max={offerType === "percentage" ? 100 : undefined}
                  value={offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                  placeholder={offerType === "percentage" ? "e.g., 20" : "e.g., 500"}
                  suffix={offerType === "percentage" ? "%" : "FCFA"}
                  helperText={
                    offerType === "percentage"
                      ? "Percentage discount off the trip total (1 to 100)."
                      : "Fixed FCFA discount off the trip total."
                  }
                />
              </div>
            </div>

            {/* Applicability Rule (applyOn) - Option 1 Single First Ride Lock */}
            <div className="space-y-2">
              {activeFirstRideOffer && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
                  <Lock className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-amber-800">
                      First Ride offer is already locked
                    </p>
                    <p className="text-amber-700 leading-relaxed">
                      "<strong>{activeFirstRideOffer.name || "Existing Offer"}</strong>" is currently active as First Ride promo. To prevent conflicting discounts, other offers can only be configured for <strong>After First Ride</strong>, <strong>First N Rides</strong>, or <strong>All Rides</strong>.
                    </p>
                  </div>
                </div>
              )}

              <SelectInput
                label="Applicability / Eligibility Rule"
                value={typeof applyOn === "object" && applyOn?.target ? applyOn.target.value : applyOn}
                onChange={(e) => {
                  const val = typeof e === "object" && e?.target ? e.target.value : e;
                  setApplyOn(val);
                }}
                options={[
                  {
                    value: "ONLY_FIRST_RIDE",
                    label: activeFirstRideOffer
                      ? `🔒 Only First Ride (Locked: Active on "${activeFirstRideOffer.name || "Existing Offer"}")`
                      : "Only First Ride (New users on trip #1)",
                    disabled: Boolean(activeFirstRideOffer),
                  },
                  {
                    value: "AFTER_FIRST_RIDE",
                    label: "After First Ride (Subsequent trips)",
                  },
                  {
                    value: "FIRST_N_RIDES",
                    label: "First N Rides (e.g. First 5 rides)",
                  },
                  {
                    value: "ALL_RIDES",
                    label: "All Rides (Every completed trip)",
                  },
                ]}
                helperText={
                  activeFirstRideOffer
                    ? "First ride option is locked while another active first-ride offer is in circulation."
                    : "Controls which rides qualify for this offer."
                }
              />
            </div>

            {/* Conditional: First N Rides Count */}
            {applyOn === "FIRST_N_RIDES" && (
              <div className="max-w-md">
                <NumberInput
                  label="Number of Applicable Rides"
                  required
                  min={1}
                  max={100}
                  value={firstNRidesCount}
                  onChange={(e) => setFirstNRidesCount(e.target.value)}
                  suffix="Rides"
                  placeholder="e.g., 5"
                  helperText="User will receive this discount on each of their first X completed rides."
                />
              </div>
            )}

            {/* Conditional / Optional: Subsequent ride discount */}
            {applyOn === "ONLY_FIRST_RIDE" && (
              <div className="max-w-md">
                <NumberInput
                  label="After First Ride Discount (% off subsequent rides - optional)"
                  min={0}
                  max={100}
                  value={afterFirstRideDiscount}
                  onChange={(e) => setAfterFirstRideDiscount(e.target.value)}
                  suffix="%"
                  placeholder="e.g., 10"
                  helperText="Optional: also give this % discount on rides after their 1st ride is finished."
                />
              </div>
            )}

            {/* Optional limits: maxDiscount and minRideAmount */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 pt-3 border-t border-emerald-100">
              <NumberInput
                label="Maximum Discount Cap (Optional FCFA)"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="e.g., 2000"
                suffix="FCFA"
                helperText="Maximum discount amount allowed per ride (leave empty for no cap)."
              />
              <NumberInput
                label="Minimum Ride Amount (Optional FCFA)"
                min={0}
                value={minRideAmount}
                onChange={(e) => setMinRideAmount(e.target.value)}
                placeholder="e.g., 1000"
                suffix="FCFA"
                helperText="Minimum trip fare required before this offer applies."
              />
            </div>
          </div>
        )}

        {/* Display Sequence Priority */}
        <div className="max-w-md">
          <NumberInput
            label="Display Sequence Priority"
            icon={ListOrdered}
            min={1}
            max={maxSlot}
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            suffix={`Slot #${Math.min(Math.max(1, Number(slot) || 1), maxSlot)}`}
            helperText="Position in the carousel (1 = first). Other items shift to make room."
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-6">
          <Button
            variant="secondary"
            onClick={() => {
              resetForm();
              setView("list");
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isLoading || isUploading}
            loading={isLoading}
            icon={isEditing ? SquarePen : Plus}
          >
            {isEditing
              ? t("Update {type}", { type: t(isOffer ? "Offer" : "Banner") })
              : t("Publish {type}", { type: t(isOffer ? "Offer" : "Banner") })}
          </Button>
        </div>
      </form>

      <div className="flex items-start gap-3 rounded-xl bg-indigo-50/70 px-5 py-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm">
          <Info className="h-4 w-4" />
        </span>
        <p className="text-sm text-gray-700">
          Publishing saves the carousel immediately. Offers and banners will reflect on rider mobile devices according to their slot order and eligibility rules.
        </p>
      </div>
    </div>
  );
}
