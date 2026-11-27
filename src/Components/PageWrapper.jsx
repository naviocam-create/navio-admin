"use client";


export function PageWrapper({ children, className = "" }) {
  return (
    <div className={`min-h-screen px-2 sm:px-0 py-4 md:py-0 ${className}`}>
      <div className="container mx-auto max-w-7xl">
        {children}
      </div>
    </div>
  );
}


export function CardWrapper({ children, className = "" }) {
  return (
    <div className={`bg-white rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl p-4 md:p-6  ${className}`}>
      {children}
    </div>
  );
}


export function SectionTitle({ children, className = "" }) {
  return (
    <h2 className={`text-xl sm:text-2xl font-bold text-gray-900 ${className}`}>
      {children}
    </h2>
  );
}


export function SectionSubtitle({ children, className = "" }) {
  return (
    <p className={`text-sm sm:text-base text-gray-600 ${className}`}>
      {children}
    </p>
  );
}


export function InputField({
  label,
  error,
  required,
  inputClassName = "",
  ...props
}) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs sm:text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <input
        {...props}
        className={`w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm sm:text-base ${inputClassName} ${
          error ? "border-red-500" : ""
        }`}
      />
      {error && <p className="text-xs sm:text-sm text-red-500">{error}</p>}
    </div>
  );
}

/**
 * Button - Consistent button styling
 */
export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const baseStyles = "font-medium rounded-lg transition-colors text-sm sm:text-base flex items-center justify-center gap-2";

  const variants = {
    primary: "bg-[#0BBF5C] hover:bg-[#09a650] text-white shadow-sm",
    secondary: "bg-gray-600 hover:bg-gray-700 text-white shadow-sm",
    danger: "bg-red-600 hover:bg-red-700 text-white shadow-sm",
    success: "bg-[#0BBF5C] hover:bg-[#09a650] text-white shadow-sm",
    ghost: "bg-gray-100 hover:bg-gray-200 text-gray-700",
  };

  const sizes = {
    sm: "px-3 sm:px-4 py-1 sm:py-2",
    md: "px-4 sm:px-6 py-2 sm:py-3",
    lg: "px-6 sm:px-8 py-3 sm:py-4",
  };

  return (
    <button
      {...props}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Grid - Consistent grid layout
 */
export function Grid({ children, cols = 3, className = "" }) {
  const colClasses = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-2 md:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  };

  return (
    <div className={`grid ${colClasses[cols] || colClasses[3]} gap-3 sm:gap-6 ${className}`}>
      {children}
    </div>
  );
}

/**
 * Table - Consistent table styling
 */
export function Table({ children, className = "" }) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full border-collapse border border-gray-200 text-sm sm:text-base ${className}`}>
        {children}
      </table>
    </div>
  );
}

/**
 * InfoBox - Consistent info message box
 */
export function InfoBox({ children, variant = "info", className = "" }) {
  const variants = {
    info: "bg-blue-50 border border-blue-200 text-blue-800",
    success: "bg-green-50 border border-green-200 text-green-800",
    warning: "bg-yellow-50 border border-yellow-200 text-yellow-800",
    error: "bg-red-50 border border-red-200 text-red-800",
    green: "bg-green-50 border border-green-200 text-green-800",
    orange: "bg-orange-50 border border-orange-200 text-orange-800",
  };

  return (
    <div className={`rounded-lg p-3 sm:p-4 text-xs sm:text-sm ${variants[variant]} ${className}`}>
      {children}
    </div>
  );
}

/**
 * SpacedContent - Consistent spacing between sections
 */
export function SpacedContent({ children, className = "" }) {
  return (
    <div className={`space-y-4 ${className}`}>
      {children}
    </div>
  );
}
