import React, { useEffect, useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Download, ZoomIn } from "lucide-react";

export default function Lightbox({ images, initialIndex = 0, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const prev = useCallback(() => {
    setDirection(-1);
    setIndex((i) => (i - 1 + images.length) % images.length);
    setZoomed(false);
  }, [images.length]);

  const next = useCallback(() => {
    setDirection(1);
    setIndex((i) => (i + 1) % images.length);
    setZoomed(false);
  }, [images.length]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose, prev, next]);

  const variants = {
    enter: (d) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0 }),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[999] bg-black/95 backdrop-blur-xl flex flex-col"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      data-testid="lightbox"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 bg-[#C9A84C] rounded-full" />
          <span className="text-white/60 text-sm">
            {index + 1} <span className="text-white/30">/</span> {images.length}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setZoomed(!zoomed)}
            className={`p-2 rounded-sm border transition-all text-sm flex items-center gap-1.5 ${zoomed ? "bg-[#C9A84C] border-[#C9A84C] text-black" : "border-white/10 text-white/50 hover:text-white"}`}
            data-testid="lightbox-zoom"
          >
            <ZoomIn size={15} /> Zoom
          </button>
          <a
            href={images[index]}
            download
            target="_blank"
            rel="noreferrer"
            className="p-2 border border-white/10 rounded-sm text-white/50 hover:text-white transition-colors"
            title="Download"
          >
            <Download size={15} />
          </a>
          <button
            onClick={onClose}
            className="p-2 border border-white/10 rounded-sm text-white/50 hover:text-white hover:border-white/30 transition-colors"
            data-testid="lightbox-close"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main image */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center">
        <AnimatePresence custom={direction} mode="wait">
          <motion.div
            key={index}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 350, damping: 40 }}
            className="absolute inset-0 flex items-center justify-center p-8"
          >
            <motion.img
              src={images[index]}
              alt={`Vehicle view ${index + 1}`}
              animate={{ scale: zoomed ? 1.8 : 1 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className={`max-w-full max-h-full object-contain rounded-sm select-none ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
              onClick={() => setZoomed(!zoomed)}
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>

        {/* Nav arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-sm bg-black/60 border border-white/10 hover:bg-[#C9A84C]/20 hover:border-[#C9A84C]/50 text-white flex items-center justify-center transition-all group"
              data-testid="lightbox-prev"
            >
              <ChevronLeft size={22} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-sm bg-black/60 border border-white/10 hover:bg-[#C9A84C]/20 hover:border-[#C9A84C]/50 text-white flex items-center justify-center transition-all group"
              data-testid="lightbox-next"
            >
              <ChevronRight size={22} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="shrink-0 px-6 py-4 border-t border-white/10 flex gap-2 justify-center overflow-x-auto">
          {images.map((img, i) => (
            <motion.button
              key={i}
              onClick={() => { setDirection(i > index ? 1 : -1); setIndex(i); setZoomed(false); }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className={`shrink-0 w-16 h-12 rounded-sm overflow-hidden border-2 transition-all ${i === index ? "border-[#C9A84C] opacity-100" : "border-transparent opacity-40 hover:opacity-70"}`}
              data-testid={`lightbox-thumb-${i}`}
            >
              <img src={img} alt={`thumb ${i + 1}`} className="w-full h-full object-cover" />
            </motion.button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
