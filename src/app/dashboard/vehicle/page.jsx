"use client";

import { useLanguage } from "@/hooks/use-language";
import { useEffect, useState } from "react";
import {
  Truck,
  CarFront,
  Bike,
  Zap,
  Plus,
  Download,
  User,
  Layers,
  UtensilsCrossed,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  createTruck,
  getAllTrucks,
  getTruckById,
  deleteTruckById,
  updateTruck,
} from "@/redux/vehicleActions";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import currencySign from "@/utils/currencySign";
import {
  PageHeader,
  StatTile,
  Tabs,
  SearchInput,
  Button,
  IconButton,
  StatusBadge,
  TablePagination,
} from "@/Components/ui";
import VehicleFormModal from "./VehicleFormModal";
import VehicleDetailModal from "./VehicleDetailModal";

const PAGE_SIZE = 8;

const isMicro = (v) => Number(v?.maxPassengers) <= 2;

const TABS = [
  { key: "all", label: "All Vehicles", match: () => true },
  { key: "ride", label: "Ride Fleet", match: (v) => ["ride", "both"].includes((v.module || "ride").toLowerCase()) },
  { key: "food", label: "Food Delivery", match: (v) => ["food", "both"].includes((v.module || "ride").toLowerCase()) },
  { key: "micro", label: "Micro-mobility", match: isMicro },
];

export default function Dashboard({ moduleName = "Vehicle" }) {
  const { lang, t } = useLanguage();
  const selectedModule = useSelector((state) => state.module?.selectedModule);
  const currentModuleType = selectedModule?.type || "ride";

  const [activeTab, setActiveTab] = useState(currentModuleType === "food" ? "food" : "all");
  const [page, setPage] = useState(1);
  const [truckName, setTruckName] = useState("");
  const [truckModule, setTruckModule] = useState(currentModuleType === "food" ? "food" : "ride");
  const [maxPassengers, setMaxPassengers] = useState("");
  const [baseFare, setBaseFare] = useState("");
  const [ratePerKm, setRatePerKm] = useState("");
  const [image, setImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Sync tab when admin switches active module in top bar
  useEffect(() => {
    if (selectedModule?.type === "food") {
      setActiveTab("food");
      setTruckModule("food");
    } else if (selectedModule?.type === "ride") {
      setActiveTab("ride");
      setTruckModule("ride");
    }
  }, [selectedModule?.type]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("search");
      if (q !== null) setSearchQuery(q);
    }
    const handleGlobalSearch = (e) => {
      if (e?.detail?.query !== undefined) setSearchQuery(e.detail.query);
    };
    window.addEventListener("navio-global-search", handleGlobalSearch);
    return () => window.removeEventListener("navio-global-search", handleGlobalSearch);
  }, []);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

  const router = useRouter();
  const dispatch = useDispatch();

  const { isAuthenticated } = useSelector((state) => state.user);
  const { truck, singleTruck, loading } = useSelector((state) => state.vehicle);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(getAllTrucks({ admin: true }));
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (isEditing && singleTruck) {
      setTruckName(singleTruck.name || "");
      setTruckModule(singleTruck.module || "ride");
      setMaxPassengers(singleTruck.maxPassengers || "");
      setBaseFare(singleTruck.base_fare ?? singleTruck.baseFare ?? "");
      setRatePerKm(singleTruck.ratePerKm || "");
    }
  }, [singleTruck, isEditing]);

  const handleAddTruck = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!truckName.trim()) {
      toast.error("Please enter vehicle type name");
      return;
    }
    const passengersNum = Number(maxPassengers);
    if (!maxPassengers || isNaN(passengersNum) || passengersNum < 1) {
      toast.error("Maximum passengers must be at least 1");
      return;
    }
    const rateNum = Number(ratePerKm);
    if (ratePerKm === "" || isNaN(rateNum) || rateNum < 0) {
      toast.error("Rate per km cannot be negative");
      return;
    }
    const baseFareNum = Number(baseFare);
    if (baseFare !== "" && (isNaN(baseFareNum) || baseFareNum < 0)) {
      toast.error("Base fare cannot be negative");
      return;
    }

    const formData = new FormData();
    formData.append("name", truckName.trim());
    formData.append("module", truckModule || "ride");
    formData.append("maxPassengers", maxPassengers);
    formData.append("base_fare", baseFare || "0");
    formData.append("ratePerKm", ratePerKm);

    if (image) {
      formData.append("vehicleimg", image);
    }

    try {
      if (isEditing && editId) {
        await dispatch(updateTruck(editId, formData));
      } else {
        await dispatch(createTruck(formData));
      }
      resetForm();
      setIsFormModalOpen(false);
      dispatch(getAllTrucks({ admin: true }));
    } catch (err) {
      console.error("Failed to save vehicle:", err);
    }
  };

  const resetForm = () => {
    setTruckName("");
    setTruckModule(selectedModule?.type === "food" ? "food" : "ride");
    setMaxPassengers("");
    setBaseFare("");
    setRatePerKm("");
    setImage(null);
    setIsEditing(false);
    setEditId(null);
  };

  const handleViewDetails = (item) => {
    setSelectedTruck(item);
    setIsDetailModalOpen(true);
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        dispatch(deleteTruckById(id)).then(() => {
          dispatch(getAllTrucks({ admin: true }));
          Swal.fire("Deleted!", "Vehicle has been deleted.", "success");
        });
      }
    });
  };

  const handleEdit = (id) => {
    setIsEditing(true);
    setEditId(id);
    dispatch(getTruckById(id)).then(() => {
      setIsFormModalOpen(true);
    });
  };

  const allTrucks = Array.isArray(truck) ? truck : [];
  const tabCounts = Object.fromEntries(TABS.map((t) => [t.key, allTrucks.filter(t.match).length]));
  const tabMatch = TABS.find((t) => t.key === activeTab)?.match || (() => true);
  const filteredTrucks = allTrucks.filter(
    (item) => tabMatch(item) && item.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const rideFleet = allTrucks.filter((v) => ["ride", "both"].includes((v.module || "ride").toLowerCase()));
  const foodFleet = allTrucks.filter((v) => ["food", "both"].includes((v.module || "ride").toLowerCase()));
  const activeCount = allTrucks.filter((v) => String(v.status || "Active").toLowerCase() === "active").length;
  const tierLabel = (n) => `${n} Tier${n === 1 ? "" : "s"}`;

  const totalPages = Math.max(1, Math.ceil(filteredTrucks.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredTrucks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const exportCsv = () => {
    const header = ["Vehicle Name", "Service Module", "Max Passengers", "Base Fare", "Rate / Km", "Status"];
    const lines = filteredTrucks.map((v) =>
      [v.name || "", (v.module || "ride").toUpperCase(), v.maxPassengers ?? "", v.base_fare ?? 0, v.ratePerKm ?? "", v.status || "Active"]
        .map((x) => `"${String(x).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vehicle-types.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const uiTabs = TABS.map((t) => ({
    key: t.key,
    label: t.label,
    count: tabCounts[t.key],
  }));

  return (
    <div className="space-y-7">
      {/* Title & Actions */}
      <PageHeader
        title="Vehicle Types"
        description="Manage fleet categories, service modules (Ride / Food), passenger capacity, and base rates"
        actions={
          <>
            <Button
              variant="secondary"
              icon={Download}
              onClick={exportCsv}
              disabled={!filteredTrucks.length}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => {
                resetForm();
                setIsFormModalOpen(true);
              }}
            >
              Add Vehicle Type
            </Button>
          </>
        }
      />

      {/* Summary tiles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatTile
          label="Total Vehicle Tiers"
          value={allTrucks.length}
          icon={Layers}
          iconWrap="bg-gray-100 text-gray-700"
          sub={
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {activeCount} Active
            </span>
          }
        />
        <StatTile
          label="Ride Fleet Categories"
          value={tierLabel(rideFleet.length)}
          icon={CarFront}
          iconWrap="bg-blue-50 text-blue-600"
          sub={<span className="text-gray-500">{rideFleet.map((v) => v.name).join(", ") || "—"}</span>}
        />
        <StatTile
          label="Food Delivery Fleet"
          value={tierLabel(foodFleet.length)}
          icon={UtensilsCrossed}
          iconWrap="bg-amber-50 text-amber-600"
          sub={<span className="text-gray-500">{foodFleet.map((v) => v.name).join(", ") || "—"}</span>}
        />
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={uiTabs}
            activeTab={activeTab}
            onChange={(key) => {
              setActiveTab(key);
              setPage(1);
            }}
          />

          <div className="w-full sm:w-72">
            <SearchInput
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              onClear={() => setSearchQuery("")}
              placeholder="Search vehicle type..."
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-y border-gray-200 bg-gray-50">
              <tr>
                {["Vehicle", "Vehicle Name", "Service Module", "Max Capacity", "Rate / Km", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 first:pl-16">
                    {h}
                  </th>
                ))}
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pageRows.length > 0 ? (
                pageRows.map((item) => {
                  const micro = isMicro(item);
                  const mod = (item.module || "ride").toLowerCase();
                  return (
                    <tr key={item._id} className="hover:bg-gray-50/70">
                      <td className="px-6 py-4 pl-16">
                        <span
                          className={`flex h-12 w-14 items-center justify-center overflow-hidden rounded-xl border ${
                            mod === "food"
                              ? "border-amber-100 bg-amber-50 text-amber-700"
                              : micro
                              ? "border-orange-100 bg-orange-50 text-orange-600"
                              : "border-blue-100 bg-blue-50 text-blue-700"
                          }`}
                        >
                          {item.vehicleimg ? (
                            <img src={item.vehicleimg} alt={item.name} className="h-10 w-12 object-contain" />
                          ) : mod === "food" ? (
                            <UtensilsCrossed className="h-5 w-5" />
                          ) : micro ? (
                            <Bike className="h-5 w-5" />
                          ) : (
                            <CarFront className="h-5 w-5" />
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-base font-medium text-gray-900">{item.name}</div>
                        <div className="text-xs text-gray-400">
                          {micro ? "Micro-mobility" : "Standard fleet"}
                          {item.createdAt ? t(" · added {date}", { date: new Date(item.createdAt).toLocaleDateString(lang) }) : ""}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
                            mod === "food"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : mod === "both"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                          }`}
                        >
                          {mod === "food" ? (
                            <>
                              <UtensilsCrossed className="h-3 w-3" /> Food Delivery
                            </>
                          ) : mod === "both" ? (
                            <>
                              <Layers className="h-3 w-3" /> Ride & Food
                            </>
                          ) : (
                            <>
                              <CarFront className="h-3 w-3" /> Ride Booking
                            </>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          {item.maxPassengers} Passenger{Number(item.maxPassengers) === 1 ? "" : "s"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm">
                        <span className="font-semibold text-gray-900">{currencySign(item.ratePerKm)}</span>
                        <span className="text-xs text-gray-400"> / km</span>
                        {item.base_fare !== undefined && item.base_fare !== null && (
                          <div className="text-xs font-medium text-emerald-700">
                            Base: {currencySign(item.base_fare)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={item.status || "Active"} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <IconButton
                            variant="edit"
                            title="Edit"
                            onClick={() => handleEdit(item._id)}
                          />
                          <IconButton
                            variant="view"
                            title="View"
                            onClick={() => handleViewDetails(item)}
                          />
                          <IconButton
                            variant="delete"
                            title="Delete"
                            onClick={() => handleDelete(item._id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-sm text-gray-500">
                    {loading ? "Loading Vehicle types..." : "No Vehicle types found"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredTrucks.length}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Form Modal */}
      {isFormModalOpen && (
        <VehicleFormModal
          isEditing={isEditing}
          singleTruck={singleTruck}
          truckName={truckName}
          setTruckName={setTruckName}
          truckModule={truckModule}
          setTruckModule={setTruckModule}
          maxPassengers={maxPassengers}
          setMaxPassengers={setMaxPassengers}
          baseFare={baseFare}
          setBaseFare={setBaseFare}
          ratePerKm={ratePerKm}
          setRatePerKm={setRatePerKm}
          image={image}
          setImage={setImage}
          loading={loading}
          onSubmit={handleAddTruck}
          onClose={() => {
            resetForm();
            setIsFormModalOpen(false);
          }}
        />
      )}

      {/* Details Modal */}
      {isDetailModalOpen && selectedTruck && (
        <VehicleDetailModal
          selectedTruck={selectedTruck}
          isMicro={isMicro}
          onClose={() => setIsDetailModalOpen(false)}
        />
      )}
    </div>
  );
}
