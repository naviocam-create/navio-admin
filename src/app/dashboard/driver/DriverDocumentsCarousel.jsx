import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileWarning } from "lucide-react";

const DriverDocumentsCarousel = ({ selectedDriverDetails }) => {
    const [currentDocumentIndex, setCurrentDocumentIndex] = useState(0);
    const [isZoomed, setIsZoomed] = useState(false);
    const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const imageContainerRef = useRef(null);
    const imageRef = useRef(null);

    const documents = [
        {
            type: "Profile Photo",
            image: selectedDriverDetails.image,
        },
        {
            type: "Driving License",
            image: selectedDriverDetails.dl_image,
            number: selectedDriverDetails.dl_number,
            numberLabel: "DL Number",
        },
        {
            type: "National ID",
            image: selectedDriverDetails.national_id,
            number: selectedDriverDetails.national_id_no,
            numberLabel: "ID Number",
        },
        {
            type: "Vehicle Number Plate",
            image: selectedDriverDetails.number_plate_image,
            number: selectedDriverDetails.number_plate_no,
            numberLabel: "Plate Number",
        },
        {
            type: "Vehicle Photo",
            image: selectedDriverDetails.vehicle_image,
        },
        {
            type: "Background Check Document",
            image: selectedDriverDetails.background_check_document,
        },
        {
            type: "Address Support Letter",
            image: selectedDriverDetails.address_support_letter,
        },
    ].filter((doc) => doc.image && typeof doc.image === "string" && doc.image.startsWith("http"));

    const handleNext = () => {
        setCurrentDocumentIndex((prevIndex) => (prevIndex + 1) % documents.length);
        setIsZoomed(false);
        setPanPosition({ x: 0, y: 0 });
    };

    const handlePrevious = () => {
        setCurrentDocumentIndex((prevIndex) =>
            prevIndex === 0 ? documents.length - 1 : prevIndex - 1
        );
        setIsZoomed(false);
        setPanPosition({ x: 0, y: 0 });
    };

    if (documents.length === 0) {
        return (
            <div className="mt-3 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 py-8 text-gray-400">
                <FileWarning className="h-6 w-6" />
                <p className="text-xs">No documents uploaded</p>
            </div>
        );
    }

    const safeIndex = Math.min(currentDocumentIndex, documents.length - 1);
    const currentDocument = documents[safeIndex];

    const toggleZoom = () => {
        setIsZoomed(!isZoomed);
        setPanPosition({ x: 0, y: 0 });
    };

    const handleMouseDown = (e) => {
        if (!isZoomed) return;
        e.preventDefault();
        setIsDragging(true);
        const rect = imageContainerRef.current.getBoundingClientRect();
        setStartPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    const handleMouseMove = (e) => {
        if (!isZoomed || !isDragging) return;
        e.preventDefault();
        const rect = imageContainerRef.current.getBoundingClientRect();
        const newX = e.clientX - rect.left - startPos.x;
        const newY = e.clientY - rect.top - startPos.y;
        const maxPanX = 150;
        const maxPanY = 150;
        setPanPosition({
            x: Math.max(Math.min(newX, maxPanX), -maxPanX),
            y: Math.max(Math.min(newY, maxPanY), -maxPanY),
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold text-gray-900">
                    {currentDocument.type}
                </h3>
                <span className="text-[11px] text-gray-500">
                    {safeIndex + 1} / {documents.length}
                </span>
            </div>

            <div className="relative flex min-h-[280px] w-full items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                {documents.length > 1 && (
                    <button
                        onClick={handlePrevious}
                        className="absolute left-2 z-10 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                )}

                <div
                    ref={imageContainerRef}
                    className="relative flex min-h-[280px] w-full max-w-xl items-center justify-center overflow-hidden"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    <img
                        ref={imageRef}
                        src={currentDocument.image}
                        alt={currentDocument.type}
                        className={`max-h-[360px] max-w-full object-contain transition-transform duration-300 ease-in-out ${
                            isZoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
                        }`}
                        style={{
                            transform: isZoomed
                                ? `scale(2) translate(${panPosition.x}px, ${panPosition.y}px)`
                                : "scale(1)",
                        }}
                        onClick={toggleZoom}
                    />

                    <button
                        onClick={toggleZoom}
                        className="absolute right-2 top-2 z-10 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
                        title={isZoomed ? "Zoom Out" : "Zoom In"}
                    >
                        {isZoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                    </button>
                </div>

                {documents.length > 1 && (
                    <button
                        onClick={handleNext}
                        className="absolute right-2 z-10 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>
                )}
            </div>

            {currentDocument.number && (
                <div className="text-center">
                    <p className="text-xs text-gray-600">
                        {currentDocument.numberLabel}:
                        <span className="ml-1 font-semibold text-gray-900">
                            {currentDocument.number}
                        </span>
                    </p>
                </div>
            )}

            {documents.length > 1 && (
                <div className="flex flex-wrap justify-center gap-2">
                    {documents.map((doc, index) => (
                        <button
                            key={index}
                            onClick={() => {
                                setCurrentDocumentIndex(index);
                                setIsZoomed(false);
                                setPanPosition({ x: 0, y: 0 });
                            }}
                            className={`h-14 w-14 overflow-hidden rounded-md border-2 transition-all ${
                                index === safeIndex
                                    ? "border-blue-600"
                                    : "border-transparent opacity-60 hover:opacity-100"
                            }`}
                        >
                            <img
                                src={doc.image}
                                alt={doc.type}
                                className="h-full w-full object-cover"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DriverDocumentsCarousel;
