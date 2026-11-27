"use client";

export default function CarouselPageWrapper({
  title,
  description,
  iconBgColor = "bg-blue-100",
  iconColor = "text-blue-600",
  accentColor = "blue",
  children,
  icon: Icon,
}) {
  const accentColors = {
    blue: {
      bg: "bg-blue-100",
      text: "text-blue-600",
      hover: "hover:border-blue-400",
      button: "bg-blue-600 hover:bg-blue-700",
      focus: "focus:ring-blue-500 focus:border-blue-500",
    },
    purple: {
      bg: "bg-purple-100",
      text: "text-purple-600",
      hover: "hover:border-purple-400",
      button: "bg-purple-600 hover:bg-purple-700",
      focus: "focus:ring-purple-500 focus:border-purple-500",
    },
    orange: {
      bg: "bg-orange-100",
      text: "text-orange-600",
      hover: "hover:border-orange-400",
      button: "bg-orange-600 hover:bg-orange-700",
      focus: "focus:ring-orange-500 focus:border-orange-500",
    },
    green: {
      bg: "bg-green-100",
      text: "text-green-600",
      hover: "hover:border-green-400",
      button: "bg-green-600 hover:bg-green-700",
      focus: "focus:ring-green-500 focus:border-green-500",
    },
  };

  const colors = accentColors[accentColor] || accentColors.blue;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 px-2 sm:px-4 py-4 sm:py-8">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl p-4 sm:p-6 md:p-8 mb-4 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                {description}
              </p>
            </div>
            {Icon && (
              <div className={`p-2 sm:p-3 ${colors.bg} rounded-full flex-shrink-0`}>
                <Icon className={`w-6 h-6 sm:w-8 sm:h-8 ${colors.text}`} />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4 sm:space-y-8">
          {children({
            colors,
            wrapperClasses: {
              card: "bg-white rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl p-4 sm:p-6 md:p-8",
              input: `w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 text-gray-700 rounded-lg ${colors.focus} transition-colors text-sm sm:text-base`,
              button: `px-4 sm:px-6 py-2 sm:py-3 ${colors.button} text-white rounded-lg transition-colors font-medium text-sm sm:text-base`,
              uploadArea: `border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 text-center ${colors.hover} transition-colors`,
              gridItem: "relative bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200 hover:shadow-md transition-shadow",
              table: "w-full border-collapse border border-gray-200 text-sm sm:text-base",
            },
          })}
        </div>
      </div>
    </div>
  );
}
