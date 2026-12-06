"use client";
import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./Gallery.module.scss";

const certificates = [
  { src: "/images/gallery/image-01.jpg", description: "Certificate recognizing consistent learning and technical growth." },
  { src: "/images/gallery/image-02.jpg", description: "Achievement earned through hands-on project work and applied problem solving." },
  { src: "/images/gallery/image-03.jpg", description: "Credential highlighting practical exposure to modern data workflows." },
  { src: "/images/gallery/image-04.jpg", description: "Recognition for building analytical thinking through structured training." },
  { src: "/images/gallery/image-05.jpg", description: "Certificate focused on translating raw information into usable insights." },
  { src: "/images/gallery/image-06.jpg", description: "Milestone for completing a focused technical learning program." },
  { src: "/images/gallery/image-08.jpg", description: "Awarded for strengthening foundations in technology and analytics." },
  { src: "/images/gallery/image-09.jpg", description: "Credential showing participation in skill-building and professional development." },
  { src: "/images/gallery/image-11.jpg", description: "Certificate earned through guided practice and applied learning." },
  { src: "/images/gallery/image-12.jpg", description: "Recognition for completing a domain-focused technical module." },
  { src: "/images/gallery/image-13.jpg", description: "Achievement reflecting persistence, curiosity, and continuous improvement." },
  { src: "/images/gallery/image-14.jpg", description: "Credential connected to project-based learning and real-world thinking." },
  { src: "/images/gallery/image-15.jpg", description: "Certificate highlighting progress in analytical and digital skills." },
  { src: "/images/gallery/image-16.jpg", description: "Recognition for active participation in a technical learning experience." },
  { src: "/images/gallery/image-17.jpg", description: "Achievement showcasing commitment to expanding career-ready skills." },
  { src: "/images/gallery/image-18.jpg", description: "Certificate earned by completing practical tasks and assessments." },
  { src: "/images/gallery/image-19.jpg", description: "Credential supporting a growing portfolio in data and technology." },
  { src: "/images/gallery/image-20.jpg", description: "Recognition for learning, experimentation, and applied technical practice." },
  { src: "/images/gallery/image-22.jpg", description: "Achievement that reflects curiosity and steady professional development." },
  { src: "/images/gallery/image-23.jpg", description: "Certificate marking another step in the analytics learning journey." },
  { src: "/images/gallery/image-24.jpg", description: "Recognition for continued exploration across data, AI, and digital tools." },
];

/** Where certificate #i starts its flight from. The golden angle spreads the cards over
 *  every direction (top, bottom, sides, corners); the distance puts them fully off-screen. */
const flightFor = (i: number): React.CSSProperties => {
  const a = ((i * 137.508 + 25) * Math.PI) / 180;
  const sign = i % 2 === 0 ? 1 : -1;
  return {
    ["--fx" as any]: `${Math.round(Math.cos(a) * 64)}vw`,
    ["--fy" as any]: `${Math.round(Math.sin(a) * 62)}vh`,
    ["--fr" as any]: `${sign * (16 + ((i * 7) % 26))}deg`,
    ["--d" as any]: `${Math.min(i * 80, 1600)}ms`,
  };
};

const MasonryGrid = () => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridInView, setGridInView] = useState(false);

  // The certificates assemble when the grid scrolls into view, and again the next time you come
  // back to it (it resets only once the whole grid has left the screen).
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setGridInView(true);
      return;
    }
    const enter = new IntersectionObserver(([e]) => e.isIntersecting && setGridInView(true), {
      threshold: 0.01,
      rootMargin: "0px 0px -8% 0px",
    });
    const leave = new IntersectionObserver(([e]) => !e.isIntersecting && setGridInView(false), { threshold: 0 });
    enter.observe(el);
    leave.observe(el);
    return () => {
      enter.disconnect();
      leave.disconnect();
    };
  }, []);

  const openImage = (index: number) => setSelectedIndex(index);
  const closeImage = () => setSelectedIndex(null);
  const showPrev = () =>
    setSelectedIndex((current) =>
      current === null ? null : (current - 1 + certificates.length) % certificates.length
    );
  const showNext = () =>
    setSelectedIndex((current) => (current === null ? null : (current + 1) % certificates.length));

  const selectedCertificate = selectedIndex !== null ? certificates[selectedIndex] : null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedCertificate) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedCertificate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeImage();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div
        ref={gridRef}
        className={[styles.masonryGrid, gridInView ? styles.masonryGridRevealed : ""].join(" ")}
      >
        {certificates.map((certificate, index) => (
          <div
            key={certificate.src}
            className={styles.imageContainer}
            style={flightFor(index)}
            onClick={() => openImage(index)}
          >
            {/* PERF: thumbnails go through the Next image optimiser (resized + WebP/AVIF)
                instead of downloading every full-size certificate for a ~300px tile. */}
            <Image
              src={certificate.src}
              alt={`Certificate ${index + 1}`}
              className={styles.gridImage}
              width={480}
              height={360}
              sizes="(max-width: 700px) 90vw, 320px"
              loading="lazy"
              decoding="async"
            />
            <p className={styles.imageCaption}>{certificate.description}</p>
          </div>
        ))}
      </div>

      {mounted &&
        selectedCertificate &&
        createPortal(
          <div className={styles.lightbox} onClick={closeImage}>
            <button
              type="button"
              className={`${styles.lightboxNav} ${styles.lightboxNavPrev}`}
              onClick={(event) => {
                event.stopPropagation();
                showPrev();
              }}
              aria-label="Previous certificate"
            >
              ‹
            </button>
            <div className={styles.lightboxPanel} onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                className={styles.lightboxClose}
                onClick={closeImage}
                aria-label="Close"
              >
                ✕
              </button>
              <img
                src={selectedCertificate.src}
                alt="Full certificate view"
                className={styles.lightboxImage}
                decoding="async"
              />
              <div className={styles.lightboxDescription}>
                <span>
                  Certificate detail · {selectedIndex !== null ? selectedIndex + 1 : 0} /{" "}
                  {certificates.length}
                </span>
                <p>{selectedCertificate.description}</p>
                <button type="button" onClick={closeImage}>
                  Close
                </button>
              </div>
            </div>
            <button
              type="button"
              className={`${styles.lightboxNav} ${styles.lightboxNavNext}`}
              onClick={(event) => {
                event.stopPropagation();
                showNext();
              }}
              aria-label="Next certificate"
            >
              ›
            </button>
          </div>,
          document.body
        )}
    </>
  );
};

export default MasonryGrid;
