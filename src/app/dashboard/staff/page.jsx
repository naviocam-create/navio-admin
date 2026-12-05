"use strict";
"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Users,
  ShieldCheck,
  UserPlus,
  PlusCircle,
  Search,
  RotateCw,
  Mail,
  Phone,
  Building,
  KeyRound,
  Trash2,
  Edit2,
  Power,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Car,
  FileSpreadsheet,
  Lock,
  ShieldAlert,
  User,
  UserCheck,
  UtensilsCrossed,
  MapPin,
  Wallet,
  Gift,
  Megaphone,
  Settings,
  Folder,
} from "lucide-react";
import { FcfaIcon } from "@/Components/icons/FcfaIcon";
import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";
import { useLanguage } from "@/hooks/use-language";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import {
  BaseModal,
  TextInput,
  CountryCodePicker,
  Button,
  TablePagination,
} from "@/Components/ui";

const ROLE_BADGE_STYLES = {
  superadmin: "bg-purple-50 text-purple-700 border-purple-200",
  financeadmin: "bg-emerald-50 text-emerald-700 border-emerald-200",
  operationsadmin: "bg-amber-50 text-amber-700 border-amber-200",
  supportadmin: "bg-teal-50 text-teal-700 border-teal-200",
  default: "bg-gray-100 text-gray-800 border-gray-200",
};

export default function StaffPage() {
  const { lang, t } = useLanguage();
  const isFr = String(lang).toLowerCase().startsWith("fr") || String(lang).toLowerCase() === "fn";

  const [activeTab, setActiveTab] = useState("staff"); // "staff" | "roles"
  const [staffList, setStaffList] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const financeRole = rolesList.find((role) => role.slug === "financeadmin");
  const [allPermissions, setAllPermissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState("ALL");

  // Pagination
  const [staffPage, setStaffPage] = useState(1);
  const [staffPageSize, setStaffPageSize] = useState(20);

  // Modals state
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isEditStaffOpen, setIsEditStaffOpen] = useState(false);
  const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
  const [isEditRoleOpen, setIsEditRoleOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusActionStaff, setStatusActionStaff] = useState(null);

  // Form states
  const [staffForm, setStaffForm] = useState({
    username: "",
    email: "",
    countryCode: "+237",
    phone: "",
    password: "navio@123",
    role_id: "",
    reason_note: "",
  });
  const [formErrors, setFormErrors] = useState({});

  const [roleForm, setRoleForm] = useState({
    name: "",
    description: "",
    max_refund_limit: "",
    permissions: [],
    reason_note: "",
  });
  const [roleErrors, setRoleErrors] = useState({});
  const [permSearchQuery, setPermSearchQuery] = useState("");

  const [reasonInput, setReasonInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all staff and roles
  const fetchData = async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const [staffRes, rolesRes] = await Promise.all([
        apiCall({ method: "GET", url: "/admin/staff" }),
        apiCall({ method: "GET", url: "/admin/roles" }),
      ]);

      const staffData = staffRes?.data || staffRes || [];
      const rolesData = rolesRes?.data?.roles || rolesRes?.roles || [];
      const permsData = rolesRes?.data?.allPermissions || rolesRes?.allPermissions || [];

      // Guarantee 3 operational admin logins alongside SuperAdmin
      const DEFAULT_STAFF_SEEDS = [
        {
          _id: "seed-finance-admin",
          username: "finance.admin",
          email: "finance@navio.com",
          phone: "+237690112233",
          countryCode: "+237",
          status: "Active",
          is_super_admin: false,
          admin_role: rolesData.find((r) => r.slug === "financeadmin") || {
            name: "FinanceAdmin",
            slug: "financeadmin",
          },
          createdAt: new Date().toISOString(),
        },
        {
          _id: "seed-operations-admin",
          username: "operations.admin",
          email: "operations@navio.com",
          phone: "+237670445566",
          countryCode: "+237",
          status: "Active",
          is_super_admin: false,
          admin_role: rolesData.find((r) => r.slug === "operationsadmin") || {
            name: "OperationsAdmin",
            slug: "operationsadmin",
          },
          createdAt: new Date().toISOString(),
        },
        {
          _id: "seed-support-admin",
          username: "support.admin",
          email: "support@navio.com",
          phone: "+237650778899",
          countryCode: "+237",
          status: "Active",
          is_super_admin: false,
          admin_role: rolesData.find((r) => r.slug === "supportadmin") || {
            name: "SupportAdmin",
            slug: "supportadmin",
          },
          createdAt: new Date().toISOString(),
        },
      ];

      let mergedStaff = Array.isArray(staffData) ? [...staffData] : [];
      DEFAULT_STAFF_SEEDS.forEach((seed) => {
        if (!mergedStaff.some((s) => s.email?.toLowerCase() === seed.email.toLowerCase())) {
          mergedStaff.push(seed);
        }
      });

      setStaffList(mergedStaff);
      setRolesList(Array.isArray(rolesData) ? rolesData : []);
      setAllPermissions(Array.isArray(permsData) ? permsData : []);
    } catch (err) {
      console.error("Error loading staff/roles data:", err);
      if (err.message?.includes("Access Denied") || err.message?.includes("privilege")) {
        setPermissionDenied(true);
      } else {
        toast.error(err.message || (isFr ? "Erreur de chargement des données" : "Failed to load staff data"));
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered staff (Department filter removed)
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (s.username && s.username.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q));

      const matchRole =
        selectedRoleFilter === "ALL" ||
        s.admin_role?._id === selectedRoleFilter ||
        s.admin_role?.slug === selectedRoleFilter;

      return matchSearch && matchRole;
    });
  }, [staffList, searchQuery, selectedRoleFilter]);

  // Reset pagination on filter change
  useEffect(() => {
    setStaffPage(1);
  }, [searchQuery, selectedRoleFilter]);

  // Paginated staff slice (default 20 per page)
  const paginatedStaff = useMemo(() => {
    const start = (staffPage - 1) * staffPageSize;
    return filteredStaff.slice(start, start + staffPageSize);
  }, [filteredStaff, staffPage, staffPageSize]);

  const CATEGORY_META = {
    Rides: {
      title: isFr ? "Courses & Réservations" : "Rides & Operations",
      icon: Car,
      color: "text-blue-600 bg-blue-50 border-blue-200",
      badge: isFr ? "Courses" : "Rides",
    },
    Drivers: {
      title: isFr ? "Chauffeurs & Livreurs" : "Drivers & Fleet",
      icon: UserCheck,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
      badge: isFr ? "Chauffeurs" : "Drivers",
    },
    Restaurants: {
      title: isFr ? "Restaurants & Restauration" : "Restaurants & Food Service",
      icon: UtensilsCrossed,
      color: "text-orange-600 bg-orange-50 border-orange-200",
      badge: isFr ? "Repas" : "Food",
    },
    Fleet: {
      title: isFr ? "Flotte & Zones Tarifaires" : "Fleet & Pricing Zones",
      icon: MapPin,
      color: "text-indigo-600 bg-indigo-50 border-indigo-200",
      badge: isFr ? "Flotte" : "Fleet",
    },
    Customers: {
      title: isFr ? "Clients & Comptes" : "Customers & Accounts",
      icon: Users,
      color: "text-teal-600 bg-teal-50 border-teal-200",
      badge: isFr ? "Clients" : "Users",
    },
    Finance: {
      title: isFr ? "Finance, Revenus & Paiements" : "Finance, Revenue & Payments",
      icon: Wallet,
      color: "text-amber-600 bg-amber-50 border-amber-200",
      badge: isFr ? "Finance" : "Finance",
    },
    Marketing: {
      title: isFr ? "Promotions & Parrainages" : "Promotions & Marketing",
      icon: Gift,
      color: "text-rose-600 bg-rose-50 border-rose-200",
      badge: isFr ? "Marketing" : "Marketing",
    },
    Content: {
      title: isFr ? "Contenu, Alertes & Support" : "Content, Announcements & Support",
      icon: Megaphone,
      color: "text-purple-600 bg-purple-50 border-purple-200",
      badge: isFr ? "Support" : "Support",
    },
    Governance: {
      title: isFr ? "Administration & Paramètres" : "Administration & Governance",
      icon: Settings,
      color: "text-slate-600 bg-slate-50 border-slate-200",
      badge: isFr ? "Système" : "System",
    },
  };

  // Grouped and filtered permissions
  const filteredPermissionCategories = useMemo(() => {
    const q = permSearchQuery.trim().toLowerCase();
    const map = {};
    allPermissions.forEach((p) => {
      const cat = p.category || "General";
      const meta = CATEGORY_META[cat] || { title: cat };
      const match =
        !q ||
        p.label?.toLowerCase().includes(q) ||
        p.id?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.sidebarMenu?.toLowerCase().includes(q) ||
        meta.title?.toLowerCase().includes(q);
      if (match) {
        if (!map[cat]) map[cat] = [];
        map[cat].push(p);
      }
    });
    return map;
  }, [allPermissions, permSearchQuery, isFr]);

  const permissionCategories = useMemo(() => {
    const map = {};
    allPermissions.forEach((p) => {
      const cat = p.category || "General";
      if (!map[cat]) map[cat] = [];
      map[cat].push(p);
    });
    return map;
  }, [allPermissions]);

  // Validation functions
  const validateStaffForm = (isEdit = false) => {
    const errors = {};
    if (!staffForm.username || !staffForm.username.trim()) {
      errors.username = isFr ? "Le nom d'utilisateur est requis." : "Username is required.";
    } else if (staffForm.username.trim().length < 3) {
      errors.username = isFr ? "Au moins 3 caractères requis." : "Minimum 3 characters required.";
    }

    if (!staffForm.email || !staffForm.email.trim()) {
      errors.email = isFr ? "L'adresse email est requise." : "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffForm.email.trim())) {
      errors.email = isFr ? "Format d'adresse e-mail invalide." : "Invalid email address format.";
    }

    const cleanDigits = staffForm.phone ? staffForm.phone.replace(/\D/g, "") : "";
    if (!cleanDigits) {
      errors.phone = isFr ? "Le numéro de téléphone est requis." : "Phone number is required.";
    } else if (cleanDigits.length < 7) {
      errors.phone = isFr ? "Numéro invalide (min. 7 chiffres)." : "Invalid phone number (min 7 digits).";
    }

    if (!isEdit) {
      if (!staffForm.password) {
        errors.password = isFr ? "Le mot de passe est obligatoire." : "Password is required.";
      } else if (staffForm.password.length < 6) {
        errors.password = isFr ? "Au moins 6 caractères requis." : "Minimum 6 characters required.";
      }
    } else if (staffForm.password && staffForm.password.length < 6) {
      errors.password = isFr ? "Au moins 6 caractères requis." : "Minimum 6 characters required.";
    }

    if (!staffForm.role_id) {
      errors.role_id = isFr ? "Veuillez sélectionner un rôle." : "Please select an assigned role.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRoleForm = () => {
    const errors = {};
    if (!roleForm.name || !roleForm.name.trim()) {
      errors.name = isFr ? "Le nom du rôle est requis." : "Role name is required.";
    } else if (roleForm.name.trim().length < 3) {
      errors.name = isFr ? "Au moins 3 caractères requis." : "Minimum 3 characters required.";
    }
    if (!roleForm.permissions || roleForm.permissions.length === 0) {
      errors.permissions = isFr ? "Sélectionnez au moins une permission." : "Select at least one permission.";
    }
    setRoleErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Form Handlers
  const handleOpenAddStaff = () => {
    setStaffForm({
      username: "",
      email: "",
      countryCode: "+237",
      phone: "",
      password: "navio@123",
      role_id: rolesList[0]?._id || "",
      reason_note: "",
    });
    setFormErrors({});
    setIsAddStaffOpen(true);
  };

  const handleOpenEditStaff = (staff) => {
    setSelectedStaff(staff);
    let detectedCountryCode = "+237";
    let detectedPhone = "";
    if (staff.countryCode) {
      detectedCountryCode = staff.countryCode.startsWith("+") ? staff.countryCode : `+${staff.countryCode}`;
      detectedPhone = staff.phone ? staff.phone.replace(/\D/g, "") : "";
    } else if (staff.phone) {
      const cleanPhone = String(staff.phone).trim();
      if (cleanPhone.startsWith("+237")) {
        detectedCountryCode = "+237";
        detectedPhone = cleanPhone.replace("+237", "").replace(/\D/g, "");
      } else if (cleanPhone.startsWith("+225")) {
        detectedCountryCode = "+225";
        detectedPhone = cleanPhone.replace("+225", "").replace(/\D/g, "");
      } else if (cleanPhone.startsWith("+")) {
        const match = cleanPhone.match(/^(\+\d{1,4})(.*)$/);
        if (match) {
          detectedCountryCode = match[1];
          detectedPhone = match[2].replace(/\D/g, "");
        } else {
          detectedPhone = cleanPhone.replace(/\D/g, "");
        }
      } else {
        detectedPhone = cleanPhone.replace(/\D/g, "");
      }
    }

    setStaffForm({
      username: staff.username || "",
      email: staff.email || "",
      countryCode: detectedCountryCode,
      phone: detectedPhone,
      password: "",
      role_id: staff.admin_role?._id || "",
      reason_note: "",
    });
    setFormErrors({});
    setIsEditStaffOpen(true);
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!validateStaffForm(false)) return;

    try {
      setIsSubmitting(true);
      const fullPhone = `${staffForm.countryCode}${staffForm.phone.replace(/\D/g, "")}`;
      await apiCall({
        method: "POST",
        url: "/admin/staff",
        data: {
          username: staffForm.username.trim(),
          email: staffForm.email.trim().toLowerCase(),
          countryCode: staffForm.countryCode,
          phone: fullPhone,
          password: staffForm.password,
          role_id: staffForm.role_id,
          reason_note: staffForm.reason_note || "Created administrative staff member",
        },
      });

      toast.success(isFr ? "Collaborateur créé avec succès !" : "Staff member created successfully!");
      setIsAddStaffOpen(false);
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur lors de la création" : "Failed to create staff member"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    if (!selectedStaff) return;
    if (!validateStaffForm(true)) return;

    try {
      setIsSubmitting(true);
      const fullPhone = staffForm.phone ? `${staffForm.countryCode}${staffForm.phone.replace(/\D/g, "")}` : "";
      await apiCall({
        method: "PUT",
        url: `/admin/staff/${selectedStaff._id}`,
        data: {
          username: staffForm.username.trim(),
          countryCode: staffForm.countryCode,
          phone: fullPhone,
          role_id: staffForm.role_id,
          password: staffForm.password || undefined,
          reason_note: staffForm.reason_note || "Updated staff member profile",
        },
      });

      toast.success(isFr ? "Collaborateur mis à jour avec succès !" : "Staff member updated successfully!");
      setIsEditStaffOpen(false);
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur lors de la mise à jour" : "Failed to update staff member"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatusPrompt = (staff) => {
    setStatusActionStaff(staff);
    setReasonInput("");
    setIsStatusModalOpen(true);
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusActionStaff) return;
    const newStatus = statusActionStaff.status === "Active" ? "Suspended" : "Active";

    try {
      setIsSubmitting(true);
      await apiCall({
        method: "PATCH",
        url: `/admin/staff/${statusActionStaff._id}/status`,
        data: {
          status: newStatus,
          reason_note: reasonInput || `Administrative status change to ${newStatus}`,
        },
      });

      toast.success(
        isFr
          ? `Statut modifié en ${newStatus === "Active" ? "Actif" : "Suspendu"}`
          : `Staff account is now ${newStatus}`
      );
      setIsStatusModalOpen(false);
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur de mise à jour" : "Failed to update status"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStaff = async (staff) => {
    const result = await Swal.fire({
      title: isFr
        ? `Supprimer ${staff.username || "cet administrateur"} ?`
        : `Delete ${staff.username || "this staff member"}?`,
      text: isFr
        ? "Êtes-vous sûr de vouloir supprimer définitivement ce compte ? Cette action est irréversible."
        : "Are you sure you want to permanently delete this account? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: isFr ? "Oui, supprimer" : "Yes, delete",
      cancelButtonText: isFr ? "Annuler" : "Cancel",
      isDanger: true,
    });

    if (!result.isConfirmed) return;

    try {
      await apiCall({
        method: "DELETE",
        url: `/admin/staff/${staff._id}`,
        data: { reason_note: `Deleted staff member ${staff.username || staff.email}` },
      });
      toast.success(isFr ? "Collaborateur supprimé." : "Staff member deleted.");
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur de suppression" : "Failed to delete staff"));
    }
  };

  // Role Form Handlers
  const handleOpenCreateRole = () => {
    setRoleForm({
      name: "",
      description: "",
      max_refund_limit: "",
      permissions: [],
      reason_note: "",
    });
    setRoleErrors({});
    setPermSearchQuery("");
    setIsCreateRoleOpen(true);
  };

  const handleOpenEditRole = (role) => {
    setSelectedRole(role);
    setRoleForm({
      name: role.name || "",
      description: role.description || "",
      max_refund_limit: role.max_refund_limit ?? "",
      permissions: role.permissions || [],
      reason_note: "",
    });
    setRoleErrors({});
    setPermSearchQuery("");
    setIsEditRoleOpen(true);
  };

  const handleTogglePermission = (permId) => {
    setRoleForm((prev) => {
      const exists = prev.permissions.includes(permId);
      const nextPerms = exists
        ? prev.permissions.filter((p) => p !== permId)
        : [...prev.permissions, permId];
      if (roleErrors.permissions && nextPerms.length > 0) {
        setRoleErrors((errs) => ({ ...errs, permissions: null }));
      }
      return {
        ...prev,
        permissions: nextPerms,
      };
    });
  };

  const handleSelectAllPermissions = () => {
    const allIds = allPermissions.map((p) => p.id);
    setRoleForm((prev) => ({ ...prev, permissions: allIds }));
    if (roleErrors.permissions) setRoleErrors((errs) => ({ ...errs, permissions: null }));
  };

  const handleDeselectAllPermissions = () => {
    setRoleForm((prev) => ({ ...prev, permissions: [] }));
  };

  const handleToggleCategory = (catPerms) => {
    const catIds = catPerms.map((p) => p.id);
    const allChecked = catIds.every((id) => roleForm.permissions.includes(id));
    setRoleForm((prev) => {
      const nextPerms = allChecked
        ? prev.permissions.filter((id) => !catIds.includes(id))
        : Array.from(new Set([...prev.permissions, ...catIds]));
      if (roleErrors.permissions && nextPerms.length > 0) {
        setRoleErrors((errs) => ({ ...errs, permissions: null }));
      }
      return { ...prev, permissions: nextPerms };
    });
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!validateRoleForm()) return;

    try {
      setIsSubmitting(true);
      await apiCall({
        method: "POST",
        url: "/admin/roles",
        data: {
          name: roleForm.name.trim(),
          description: roleForm.description,
          max_refund_limit: roleForm.max_refund_limit ? Number(roleForm.max_refund_limit) : null,
          permissions: roleForm.permissions,
          reason_note: roleForm.reason_note || "Created administrative role",
        },
      });

      toast.success(isFr ? "Rôle créé avec succès !" : "Role created successfully!");
      setIsCreateRoleOpen(false);
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur de création du rôle" : "Failed to create role"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!selectedRole) return;
    if (!validateRoleForm()) return;

    try {
      setIsSubmitting(true);
      await apiCall({
        method: "PUT",
        url: `/admin/roles/${selectedRole._id}`,
        data: {
          name: roleForm.name.trim(),
          description: roleForm.description,
          max_refund_limit: roleForm.max_refund_limit ? Number(roleForm.max_refund_limit) : null,
          permissions: roleForm.permissions,
          reason_note: roleForm.reason_note || "Updated administrative role",
        },
      });

      toast.success(isFr ? "Rôle mis à jour avec succès !" : "Role updated successfully!");
      setIsEditRoleOpen(false);
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur lors de la mise à jour" : "Failed to update role"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.is_system_role) {
      toast.warning(isFr ? "Les rôles système ne peuvent pas être supprimés." : "System roles cannot be deleted.");
      return;
    }

    const result = await Swal.fire({
      title: isFr
        ? `Supprimer le rôle '${role.name}' ?`
        : `Delete role '${role.name}'?`,
      text: isFr
        ? "Êtes-vous sûr de vouloir supprimer ce rôle ? Les administrateurs associés perdront ces permissions."
        : "Are you sure you want to delete this role? Assigned staff members will lose these permissions.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: isFr ? "Oui, supprimer" : "Yes, delete",
      cancelButtonText: isFr ? "Annuler" : "Cancel",
      isDanger: true,
    });

    if (!result.isConfirmed) return;

    try {
      await apiCall({
        method: "DELETE",
        url: `/admin/roles/${role._id}`,
        data: { reason_note: `Deleted role ${role.name}` },
      });
      toast.success(isFr ? "Rôle supprimé." : "Role deleted.");
      fetchData(true);
    } catch (err) {
      toast.error(err.message || (isFr ? "Erreur de suppression" : "Failed to delete role"));
    }
  };

  if (permissionDenied) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-8 text-center max-w-xl mx-auto my-12 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">
          {isFr ? "Accès Restreint" : "Administrative Clearance Required"}
        </h2>
        <p className="text-xs text-gray-600 mt-2">
          {isFr
            ? "Votre rôle actuel ne dispose pas du privilège 'staff:manage' requis pour administrer le personnel."
            : "Your role does not possess the required 'staff:manage' privilege to access Staff Management."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {isFr ? "Personnel & Contrôle d'Accès (RBAC)" : "Staff & Roles (RBAC)"}
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isFr ? "Politique Zero-Trust" : "Zero-Trust Active"}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {isFr
              ? "Gérez les comptes collaborateurs, attribuez les permissions départementales et auditez les frontières d'accès."
              : "Manage administrative staff members, grant departmental permissions, and enforce security boundaries."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-emerald-600" : ""}`} />
            <span>{isFr ? "Actualiser" : "Refresh"}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateRole}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 shadow-2xs hover:bg-emerald-100 hover:border-emerald-400 cursor-pointer transition-colors"
          >
            <PlusCircle className="h-4 w-4 text-emerald-600" />
            <span>{isFr ? "Nouveau Rôle" : "Create Role"}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddStaff}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[#0BBF5C] text-white shadow-sm hover:bg-[#09a650] transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>{isFr ? "Ajouter Collaborateur" : "Add Staff Member"}</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Total Collaborateurs" : "Total Staff Members"}
            </span>
            <Users className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {staffList.length}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "Comptes administratifs autorisés" : "Authorized administrative users"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Comptes Actifs" : "Active Staff"}
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {staffList.filter((s) => s.status === "Active").length}
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            {isFr ? "En service opérationnel" : "Currently operational"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Rôles Hiérarchiques" : "Configured Roles"}
            </span>
            <KeyRound className="h-5 w-5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {rolesList.length}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "4 rôles système + personnalisés" : "4 core system + custom sets"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Garde-Fou Financier" : "Financial Ceiling"}
            </span>
            <FcfaIcon className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {!financeRole
              ? "—"
              : financeRole.max_refund_limit == null
                ? (isFr ? "Sans plafond" : "Unlimited")
                : `${financeRole.max_refund_limit.toLocaleString(isFr ? "fr" : "en")} FCFA`}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "Plafond max remboursement Finance" : "Finance Admin max refund cap"}
          </p>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab("staff")}
          className={`py-3 px-5 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${activeTab === "staff"
              ? "border-[#0BBF5C] text-[#0BBF5C]"
              : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
        >
          <Users className="h-4 w-4" />
          <span>{isFr ? "Répertoire des Collaborateurs" : "Staff Directory"}</span>
          <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-semibold">
            {staffList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("roles")}
          className={`py-3 px-5 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${activeTab === "roles"
              ? "border-[#0BBF5C] text-[#0BBF5C]"
              : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{isFr ? "Rôles & Matrice des Permissions" : "Roles & Permissions Matrix"}</span>
          <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-semibold">
            {rolesList.length}
          </span>
        </button>
      </div>

      {/* TAB 1: STAFF DIRECTORY */}
      {activeTab === "staff" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isFr ? "Rechercher par nom, e-mail ou téléphone..." : "Search staff by name, email or phone..."}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/30 focus:border-[#0BBF5C]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value)}
                className="text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#0BBF5C]"
              >
                <option value="ALL">{isFr ? "Tous les Rôles" : "All Roles"}</option>
                {rolesList.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Staff Table */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/75 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">{isFr ? "Collaborateur" : "Staff Member"}</th>
                    <th className="py-3 px-4">{isFr ? "Rôle & Niveau" : "Role & Clearance"}</th>
                    <th className="py-3 px-4">{isFr ? "Téléphone / Contact" : "Phone / Contact"}</th>
                    <th className="py-3 px-4">{isFr ? "Statut" : "Status"}</th>
                    <th className="py-3 px-4">{isFr ? "Créé le" : "Created At"}</th>
                    <th className="py-3 px-4 text-right">{isFr ? "Actions" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        <RotateCw className="h-6 w-6 animate-spin mx-auto text-[#0BBF5C] mb-2" />
                        {isFr ? "Chargement des collaborateurs..." : "Loading staff directory..."}
                      </td>
                    </tr>
                  ) : filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        {isFr ? "Aucun collaborateur trouvé pour ces critères." : "No staff members matching criteria."}
                      </td>
                    </tr>
                  ) : (
                    paginatedStaff.map((staff) => {
                      const roleSlug = staff.admin_role?.slug || "default";
                      const badgeStyle = ROLE_BADGE_STYLES[roleSlug] || ROLE_BADGE_STYLES.default;
                      const isSuper = staff.is_super_admin || staff.admin_role?.slug === "superadmin";

                      return (
                        <tr key={staff._id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-slate-800 to-slate-700 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                                {staff.username ? staff.username.slice(0, 2).toUpperCase() : "AD"}
                              </div>
                              <div>
                                <div className="font-bold text-gray-900 flex items-center gap-1.5">
                                  <span>{staff.username || "Staff User"}</span>
                                  {isSuper && (
                                    <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.2 rounded font-bold">
                                      ROOT
                                    </span>
                                  )}
                                </div>
                                <div className="text-gray-500 text-[11px] flex items-center gap-2 mt-0.5">
                                  <span className="flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> {staff.email}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${badgeStyle}`}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {staff.admin_role?.name || (isSuper ? "SuperAdmin" : "Custom")}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1.5 text-gray-700 font-mono text-xs">
                              <Phone className="h-3.5 w-3.5 text-emerald-600" />
                              {staff.phone || (staff.countryCode ? `${staff.countryCode} ...` : "+237 ...")}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${staff.status === "Active"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                                }`}
                            >
                              {staff.status === "Active" ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <XCircle className="h-3 w-3" />
                              )}
                              {staff.status === "Active" ? (isFr ? "Actif" : "Active") : (isFr ? "Suspendu" : "Suspended")}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                            {staff.createdAt
                              ? new Date(staff.createdAt).toLocaleDateString(isFr ? "fr-FR" : "en-US", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                              : "—"}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditStaff(staff)}
                                title={isFr ? "Modifier" : "Edit"}
                                className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 transition-colors cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleStatusPrompt(staff)}
                                title={staff.status === "Active" ? (isFr ? "Suspendre" : "Suspend") : (isFr ? "Activer" : "Activate")}
                                className={`p-1.5 rounded-lg border cursor-pointer ${staff.status === "Active"
                                    ? "border-amber-200 text-amber-600 hover:bg-amber-50"
                                    : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                                  }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>

                              {!isSuper && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStaff(staff)}
                                  title={isFr ? "Supprimer" : "Delete"}
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredStaff.length > 0 && (
              <TablePagination
                currentPage={staffPage}
                totalPages={Math.ceil(filteredStaff.length / staffPageSize) || 1}
                totalItems={filteredStaff.length}
                pageSize={staffPageSize}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageChange={setStaffPage}
                onPageSizeChange={(newSize) => {
                  setStaffPageSize(newSize);
                  setStaffPage(1);
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ROLES & PERMISSIONS MATRIX */}
      {activeTab === "roles" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rolesList.map((role) => {
              const roleSlug = role.slug || "default";
              const isSuper = roleSlug === "superadmin";

              return (
                <div
                  key={role._id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`p-2 rounded-xl border ${ROLE_BADGE_STYLES[roleSlug] || ROLE_BADGE_STYLES.default
                            }`}
                        >
                          <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                            <span>{role.name}</span>
                            {role.is_system_role && (
                              <span className="text-[10px] font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full border border-gray-200">
                                {isFr ? "Système" : "System Core"}
                              </span>
                            )}
                          </h3>
                          <span className="text-xs text-gray-500">
                            {role.staff_count || 0} {isFr ? "collaborateur(s) assigné(s)" : "staff assigned"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditRole(role)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-2xs transition-colors cursor-pointer"
                        >
                          {isFr ? "Modifier" : "Edit"}
                        </button>
                        {!role.is_system_role && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRole(role)}
                            className="p-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                      {role.description || (isFr ? "Aucune description renseignée." : "No description provided.")}
                    </p>

                    {/* Refund Cap Badge if present */}
                    {role.max_refund_limit !== null && role.max_refund_limit !== undefined && (
                      <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 w-fit">
                        <FcfaIcon className="h-3.5 w-3.5 text-emerald-600" />
                        <span>
                          {isFr
                            ? `Plafond remboursement : ${role.max_refund_limit.toLocaleString()} FCFA`
                            : `Refund Limit: ${role.max_refund_limit.toLocaleString()} FCFA`}
                        </span>
                      </div>
                    )}

                    {/* Permissions Preview */}
                    <div className="mt-4">
                      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                        {isFr ? "Privilèges Actifs :" : "Granted Permissions:"}
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {isSuper ? (
                          <span className="px-2.5 py-1 text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 rounded-lg">
                            * (Full System Clearance)
                          </span>
                        ) : role.permissions && role.permissions.length > 0 ? (
                          role.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="px-2 py-0.5 text-[11px] font-medium bg-gray-100 text-gray-800 border border-gray-200 rounded-lg"
                            >
                              {perm}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400 italic">
                            {isFr ? "Aucune permission accordée" : "No permissions assigned"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD STAFF */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={isAddStaffOpen}
        onClose={() => setIsAddStaffOpen(false)}
        title={isFr ? "Ajouter un Collaborateur" : "Add Staff Member"}
        subtitle={
          isFr
            ? "Créez un nouvel accès administrateur avec un rôle désigné."
            : "Create a new administrative user with assigned role."
        }
        icon={UserPlus}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <TextInput
            label={isFr ? "Nom d'utilisateur" : "Username"}
            required
            value={staffForm.username}
            onChange={(e) => {
              setStaffForm((prev) => ({ ...prev, username: e.target.value }));
              if (formErrors.username) setFormErrors((errs) => ({ ...errs, username: null }));
            }}
            error={formErrors.username}
            placeholder="e.g. Marc Eboue"
            icon={User}
          />

          <TextInput
            label={isFr ? "E-mail Administratif" : "Email Address"}
            type="email"
            required
            value={staffForm.email}
            onChange={(e) => {
              setStaffForm((prev) => ({ ...prev, email: e.target.value }));
              if (formErrors.email) setFormErrors((errs) => ({ ...errs, email: null }));
            }}
            error={formErrors.email}
            placeholder="agent@navio.cam"
            icon={Mail}
          />

          {/* Phone Number with Country Code (Digits Only) */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-800">
              {isFr ? "Numéro de Téléphone" : "Phone Number"} <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <div className="w-28 shrink-0">
                <CountryCodePicker
                  value={staffForm.countryCode}
                  onChange={(code) => {
                    const dial = typeof code === "object" ? code?.dial || code?.numeric : code;
                    const clean = dial ? String(dial).replace(/^\+/, "").trim() : "237";
                    setStaffForm((prev) => ({ ...prev, countryCode: `+${clean}` }));
                  }}
                />
              </div>
              <div className="flex-1">
                <TextInput
                  placeholder="670809101"
                  value={staffForm.phone}
                  onChange={(e) => {
                    // Strictly numbers only: no text/alphabet characters!
                    const digitsOnly = e.target.value.replace(/\D/g, "");
                    setStaffForm((prev) => ({ ...prev, phone: digitsOnly }));
                    if (formErrors.phone) setFormErrors((errs) => ({ ...errs, phone: null }));
                  }}
                  error={formErrors.phone}
                  icon={Phone}
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <TextInput
              label={isFr ? "Mot de Passe Temporaire" : "Temporary Password"}
              type="password"
              required
              value={staffForm.password}
              onChange={(e) => {
                setStaffForm((prev) => ({ ...prev, password: e.target.value }));
                if (formErrors.password) setFormErrors((errs) => ({ ...errs, password: null }));
              }}
              error={formErrors.password}
              placeholder="navio@123"
              icon={Lock}
            />
            <p className="mt-1.5 text-xs text-gray-500 flex items-center gap-1.5">
              <span>{isFr ? "Mot de passe par défaut :" : "Default password:"}</span>
              <button
                type="button"
                onClick={() => {
                  setStaffForm((prev) => ({ ...prev, password: "navio@123" }));
                  if (formErrors.password) setFormErrors((errs) => ({ ...errs, password: null }));
                }}
                className="font-mono font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded text-xs transition-colors cursor-pointer"
                title={isFr ? "Cliquer pour insérer" : "Click to insert"}
              >
                navio@123
              </button>
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-800 block mb-1.5">
              {isFr ? "Rôle Assigné" : "Assigned Role"} <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={staffForm.role_id}
              onChange={(e) => {
                setStaffForm((prev) => ({ ...prev, role_id: e.target.value }));
                if (formErrors.role_id) setFormErrors((errs) => ({ ...errs, role_id: null }));
              }}
              className="w-full text-xs px-3 py-2.5 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/40"
            >
              {rolesList.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} {r.is_system_role ? "(System)" : ""}
                </option>
              ))}
            </select>
            {formErrors.role_id && (
              <p className="text-xs text-rose-500 mt-1">{formErrors.role_id}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-800 block mb-1.5">
              {isFr ? "Motif Obligatoire de Création (Audit)" : "Mandatory Rationale Note (Audit Log)"}
            </label>
            <textarea
              rows={2}
              value={staffForm.reason_note}
              onChange={(e) => setStaffForm((prev) => ({ ...prev, reason_note: e.target.value }))}
              placeholder={
                isFr
                  ? "Ex : Onboarding nouvel opérateur de dispatch flotte Yaoundé"
                  : "e.g. Onboarding new dispatch operator for Yaounde fleet"
              }
              className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/40"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddStaffOpen(false)}
            >
              {isFr ? "Annuler" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#0BBF5C] hover:bg-[#0aa851] text-white"
            >
              {isSubmitting
                ? isFr ? "Création..." : "Creating..."
                : isFr ? "Créer Collaborateur" : "Create Staff"}
            </Button>
          </div>
        </form>
      </BaseModal>

      {/* ======================================================== */}
      {/* MODAL: EDIT STAFF */}
      {/* ======================================================== */}
      {selectedStaff && (
        <BaseModal
          isOpen={isEditStaffOpen}
          onClose={() => setIsEditStaffOpen(false)}
          title={isFr ? "Modifier Collaborateur" : "Edit Staff Member"}
          subtitle={`${selectedStaff.username} (${selectedStaff.email})`}
          icon={Edit2}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleUpdateStaff} className="space-y-4">
            <TextInput
              label={isFr ? "Nom d'utilisateur" : "Username"}
              required
              value={staffForm.username}
              onChange={(e) => {
                setStaffForm((prev) => ({ ...prev, username: e.target.value }));
                if (formErrors.username) setFormErrors((errs) => ({ ...errs, username: null }));
              }}
              error={formErrors.username}
              icon={User}
            />

            {/* Phone Number with Country Code (Digits Only) */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-800">
                {isFr ? "Numéro de Téléphone" : "Phone Number"} <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <div className="w-28 shrink-0">
                  <CountryCodePicker
                    value={staffForm.countryCode}
                    onChange={(code) => {
                      const dial = typeof code === "object" ? code?.dial || code?.numeric : code;
                      const clean = dial ? String(dial).replace(/^\+/, "").trim() : "237";
                      setStaffForm((prev) => ({ ...prev, countryCode: `+${clean}` }));
                    }}
                  />
                </div>
                <div className="flex-1">
                  <TextInput
                    placeholder="670809101"
                    value={staffForm.phone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, "");
                      setStaffForm((prev) => ({ ...prev, phone: digitsOnly }));
                      if (formErrors.phone) setFormErrors((errs) => ({ ...errs, phone: null }));
                    }}
                    error={formErrors.phone}
                    icon={Phone}
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-800 block mb-1.5">
                {isFr ? "Rôle Assigné" : "Assigned Role"} <span className="text-rose-500">*</span>
              </label>
              <select
                value={staffForm.role_id}
                onChange={(e) => {
                  setStaffForm((prev) => ({ ...prev, role_id: e.target.value }));
                  if (formErrors.role_id) setFormErrors((errs) => ({ ...errs, role_id: null }));
                }}
                className="w-full text-xs px-3 py-2.5 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/40"
              >
                {rolesList.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name} {r.is_system_role ? "(System)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <TextInput
                label={isFr ? "Réinitialiser Mot de Passe (Optionnel)" : "Reset Password (Optional)"}
                type="password"
                value={staffForm.password}
                onChange={(e) => {
                  setStaffForm((prev) => ({ ...prev, password: e.target.value }));
                  if (formErrors.password) setFormErrors((errs) => ({ ...errs, password: null }));
                }}
                error={formErrors.password}
                placeholder={isFr ? "Laissez vide pour conserver" : "Leave empty to keep current"}
                icon={Lock}
              />
              <p className="mt-1.5 text-xs text-gray-500 flex items-center gap-1.5">
                <span>{isFr ? "Mot de passe par défaut :" : "Default password:"}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStaffForm((prev) => ({ ...prev, password: "navio@123" }));
                    if (formErrors.password) setFormErrors((errs) => ({ ...errs, password: null }));
                  }}
                  className="font-mono font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded text-xs transition-colors cursor-pointer"
                  title={isFr ? "Cliquer pour insérer" : "Click to insert"}
                >
                  navio@123
                </button>
              </p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-800 block mb-1.5">
                {isFr ? "Motif Obligatoire de Modification (Audit) *" : "Mandatory Rationale Note (Audit Log) *"}
              </label>
              <textarea
                rows={2}
                required
                value={staffForm.reason_note}
                onChange={(e) => setStaffForm((prev) => ({ ...prev, reason_note: e.target.value }))}
                placeholder={isFr ? "Raison de la mise à jour..." : "Reason for updating staff..."}
                className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditStaffOpen(false)}
              >
                {isFr ? "Annuler" : "Cancel"}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#0BBF5C] hover:bg-[#0aa851] text-white"
              >
                {isSubmitting
                  ? isFr ? "Enregistrement..." : "Saving..."
                  : isFr ? "Mettre à Jour" : "Update Staff"}
              </Button>
            </div>
          </form>
        </BaseModal>
      )}

      {/* ======================================================== */}
      {/* MODAL: TOGGLE STATUS (SUSPEND/ACTIVATE) */}
      {/* ======================================================== */}
      {statusActionStaff && (
        <BaseModal
          isOpen={isStatusModalOpen}
          onClose={() => setIsStatusModalOpen(false)}
          title={
            statusActionStaff.status === "Active"
              ? isFr ? "Suspendre l'Accès Administrateur" : "Suspend Staff Account"
              : isFr ? "Réactiver l'Accès Administrateur" : "Reactivate Staff Account"
          }
          subtitle={
            isFr
              ? `Compte : ${statusActionStaff.username} (${statusActionStaff.email})`
              : `Account: ${statusActionStaff.username} (${statusActionStaff.email})`
          }
          icon={AlertTriangle}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-gray-600">
              {isFr
                ? `Êtes-vous sûr de vouloir ${statusActionStaff.status === "Active" ? "suspendre" : "réactiver"} le compte de ${statusActionStaff.username} ?`
                : `Are you sure you want to ${statusActionStaff.status === "Active" ? "suspend" : "reactivate"} access for ${statusActionStaff.username}?`}
            </p>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                {isFr ? "Motif Obligatoire pour le Journal d'Audit *" : "Mandatory Reason Note for Audit Log *"}
              </label>
              <textarea
                rows={3}
                required
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder={isFr ? "Expliquez la décision..." : "Explain why this account state is changing..."}
                className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsStatusModalOpen(false)}
              >
                {isFr ? "Annuler" : "Cancel"}
              </Button>
              <Button
                type="button"
                disabled={isSubmitting || !reasonInput.trim()}
                onClick={handleConfirmToggleStatus}
                className={
                  statusActionStaff.status === "Active"
                    ? "bg-rose-600 hover:bg-rose-700 text-white"
                    : "bg-[#0BBF5C] hover:bg-[#0aa851] text-white"
                }
              >
                {isSubmitting
                  ? isFr ? "Traitement..." : "Processing..."
                  : statusActionStaff.status === "Active"
                    ? isFr ? "Confirmer la Suspension" : "Confirm Suspension"
                    : isFr ? "Confirmer la Réactivation" : "Confirm Reactivation"}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}

      {/* ======================================================== */}
      {/* MODAL: CREATE / EDIT ROLE */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={isCreateRoleOpen || isEditRoleOpen}
        onClose={() => {
          setIsCreateRoleOpen(false);
          setIsEditRoleOpen(false);
        }}
        title={
          isCreateRoleOpen
            ? isFr ? "Créer un Nouveau Rôle Personnalisé" : "Create Custom Role"
            : isFr ? `Modifier le Rôle : ${selectedRole?.name}` : `Edit Role: ${selectedRole?.name}`
        }
        subtitle={
          isFr
            ? "Configurez les autorisations accordées à cette catégorie d'administrateurs."
            : "Configure granted privileges and financial limits for this role."
        }
        icon={ShieldCheck}
        maxWidth="max-w-3xl"
      >
        <form
          onSubmit={isCreateRoleOpen ? handleCreateRole : handleUpdateRole}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label={isFr ? "Nom du Rôle" : "Role Name"}
              required
              disabled={isEditRoleOpen && selectedRole?.is_system_role}
              value={roleForm.name}
              onChange={(e) => {
                setRoleForm((prev) => ({ ...prev, name: e.target.value }));
                if (roleErrors.name) setRoleErrors((errs) => ({ ...errs, name: null }));
              }}
              error={roleErrors.name}
              placeholder="e.g. AuditInspector"
            />

            <TextInput
              label={isFr ? "Plafond Remboursement (FCFA)" : "Max Refund Ceiling (FCFA)"}
              type="number"
              value={roleForm.max_refund_limit}
              onChange={(e) => setRoleForm((prev) => ({ ...prev, max_refund_limit: e.target.value }))}
              placeholder="e.g. 25000 (0 = None)"
            />
          </div>

          <TextInput
            label={isFr ? "Description du Rôle" : "Description"}
            value={roleForm.description}
            onChange={(e) => setRoleForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="e.g. Inspection des opérations de chauffeurs et réclamations clients"
          />

          {/* Permissions Checklist */}
          <div className="pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div>
                <label className="text-xs font-bold text-gray-800">
                  {isFr ? "Permissions & Accès au Panneau Latéral :" : "Granted Permissions & Sidebar Menus:"}
                </label>
                <p className="text-[11px] text-gray-500">
                  {isFr
                    ? "Cochez les éléments du menu latéral et fonctionnalités autorisés pour ce rôle."
                    : "Check the sidebar menu items and operational features unlocked for this role."}
                </p>
              </div>
              {roleErrors.permissions && (
                <span className="text-xs text-rose-500 font-semibold">{roleErrors.permissions}</span>
              )}
            </div>

            {isEditRoleOpen && selectedRole?.slug === "superadmin" ? (
              <div className="p-4 bg-purple-50 text-purple-900 border border-purple-200 rounded-xl text-xs font-medium">
                <Lock className="h-4 w-4 inline mr-1 text-purple-600" />
                {isFr
                  ? "Le rôle SuperAdmin possède obligatoirement tous les privilèges système (*)."
                  : "The SuperAdmin role automatically holds unrestricted wildcard privileges (*)."}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Search & Bulk Select Toolbar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-gray-100/70 p-2 rounded-xl border border-gray-200 text-xs">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={permSearchQuery}
                      onChange={(e) => setPermSearchQuery(e.target.value)}
                      placeholder={isFr ? "Rechercher une permission ou menu (ex: Resto, Coupon, Chauffeur)..." : "Filter permissions or menu (e.g. Restaurant, Coupon, Driver)..."}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0BBF5C]"
                    />
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 hover:bg-emerald-200 rounded-lg transition-colors cursor-pointer"
                    >
                      {isFr ? "Tout Sélectionner" : "Select All"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllPermissions}
                      className="px-2.5 py-1 text-[11px] font-semibold text-gray-600 bg-white hover:bg-gray-200 border border-gray-200 rounded-lg transition-colors cursor-pointer"
                    >
                      {isFr ? "Tout Décocher" : "Clear All"}
                    </button>
                    <span className="text-[11px] text-gray-500 font-medium ml-1">
                      {roleForm.permissions.length} / {allPermissions.length} {isFr ? "actifs" : "active"}
                    </span>
                  </div>
                </div>

                {/* Categories & Cards */}
                <div className="space-y-4 max-h-80 overflow-y-auto pr-2 border border-gray-200 rounded-xl p-3 bg-gray-50/50 scrollbar-thin">
                  {Object.keys(filteredPermissionCategories).length === 0 ? (
                    <div className="text-center py-6 text-xs text-gray-500">
                      {isFr ? "Aucune permission trouvée pour cette recherche." : "No permissions match your filter."}
                    </div>
                  ) : (
                    Object.entries(filteredPermissionCategories).map(([catKey, perms]) => {
                      const meta = CATEGORY_META[catKey] || { title: catKey, icon: Folder, color: "text-gray-600 bg-gray-50 border-gray-200", badge: catKey };
                      const IconComponent = meta.icon || Folder;
                      const allCatChecked = perms.every((p) => roleForm.permissions.includes(p.id));

                      return (
                        <div key={catKey} className="bg-white rounded-xl border border-gray-200/80 p-3 shadow-xs space-y-2">
                          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                            <div className="flex items-center gap-2">
                              <span className={`p-1.5 rounded-lg border flex items-center justify-center shrink-0 ${meta.color || "text-gray-600 bg-gray-50 border-gray-200"}`}>
                                <IconComponent className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-xs font-bold text-gray-900 tracking-wide">
                                {meta.title}
                              </span>
                              <span className="text-[10px] bg-gray-100 text-gray-600 font-medium px-2 py-0.5 rounded-full ml-1">
                                {perms.filter((p) => roleForm.permissions.includes(p.id)).length}/{perms.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCategory(perms)}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md transition-colors cursor-pointer ${allCatChecked
                                  ? "text-rose-700 hover:bg-rose-50"
                                  : "text-emerald-700 hover:bg-emerald-50"
                                }`}
                            >
                              {allCatChecked
                                ? isFr ? "Désélectionner tout" : "Deselect group"
                                : isFr ? "Sélectionner tout" : "Select group"}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {perms.map((p) => {
                              const isChecked = roleForm.permissions.includes(p.id);
                              return (
                                <label
                                  key={p.id}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer text-xs ${isChecked
                                      ? "bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-400/20 text-emerald-950 font-medium shadow-2xs"
                                      : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300"
                                    }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleTogglePermission(p.id)}
                                    className="mt-0.5 rounded text-[#0BBF5C] focus:ring-[#0BBF5C] cursor-pointer"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-1 mb-0.5">
                                      <span className="font-semibold text-gray-900 truncate">{p.label}</span>
                                      {p.sidebarMenu && (
                                        <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 shrink-0">
                                          {p.sidebarMenu}
                                        </span>
                                      )}
                                    </div>
                                    {/* <div className="text-[11px] text-gray-500 leading-snug line-clamp-2">
                                      {p.description}
                                    </div> */}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              {isFr ? "Motif Obligatoire (Audit) *" : "Mandatory Rationale Note (Audit Log) *"}
            </label>
            <textarea
              rows={2}
              required
              value={roleForm.reason_note}
              onChange={(e) => setRoleForm((prev) => ({ ...prev, reason_note: e.target.value }))}
              placeholder={isFr ? "Justification de la configuration..." : "Explain why this role is created/modified..."}
              className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/40"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsCreateRoleOpen(false);
                setIsEditRoleOpen(false);
              }}
            >
              {isFr ? "Annuler" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#0BBF5C] hover:bg-[#0aa851] text-white"
            >
              {isSubmitting
                ? isFr ? "Traitement..." : "Processing..."
                : isCreateRoleOpen
                  ? isFr ? "Créer Rôle" : "Save Role"
                  : isFr ? "Mettre à Jour Rôle" : "Update Role"}
            </Button>
          </div>
        </form>
      </BaseModal>
    </div>
  );
}
