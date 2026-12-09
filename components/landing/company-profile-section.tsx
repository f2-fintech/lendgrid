"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PDF_FILE_NAME = "F2Fintech Company profile- Awareness Super Final.pdf";
const PDF_URL = `/brochures/${encodeURIComponent(PDF_FILE_NAME)}`;

const COMPANY_PROFILE_SLIDES = [
  { slideNumber: 1, title: "F2 Fintech", image: "/brochures/company-profile/slide_1.png" },
  { slideNumber: 2, title: "Who We Are", image: "/brochures/company-profile/slide_2.png" },
  { slideNumber: 3, title: "Why Choose Us?", image: "/brochures/company-profile/slide_3.png" },
  { slideNumber: 4, title: "Harpreet Singh & Abhinav Awal", image: "/brochures/company-profile/slide_4.png" },
  { slideNumber: 5, title: "Our Reach", image: "/brochures/company-profile/slide_5.png" },
  { slideNumber: 6, title: "Our Impact in Numbers", image: "/brochures/company-profile/slide_6.png" },
  { slideNumber: 7, title: "What We Do", image: "/brochures/company-profile/slide_7.png" },
  { slideNumber: 8, title: "Channel Partners", image: "/brochures/company-profile/slide_8.png" },
  { slideNumber: 9, title: "Beyond The Traditional", image: "/brochures/company-profile/slide_9.png" },
  { slideNumber: 10, title: "LendGrid", image: "/brochures/company-profile/slide_10.png" },
  { slideNumber: 11, title: "Recognition & Credibility", image: "/brochures/company-profile/slide_11.png" },
  { slideNumber: 12, title: "Bajaj Finserv Award", image: "/brochures/company-profile/slide_12.png" },
  { slideNumber: 13, title: "D-U-N-S Registered Seal", image: "/brochures/company-profile/slide_13.png" },
  { slideNumber: 14, title: "Singapore Fintech Festival 2026", image: "/brochures/company-profile/slide_14.png" },
  { slideNumber: 15, title: "What People Say", image: "/brochures/company-profile/slide_15.png" },
  { slideNumber: 16, title: "Let's Connect", image: "/brochures/company-profile/slide_16.png" },
];

const KEY_HIGHLIGHTS = [
  "Featured on Shark Tank India Season 5 & Singapore Fintech Festival",
  "Certified D-U-N-S® Registered operational trust & Bajaj Finserv Award",
  "Empowering 11,000+ happy clients & 40+ lending partners across India",
];

export function CompanyProfileSection() {
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [isFullView, setIsFullView] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const goPrev = useCallback(() => {
    setActiveSlideIndex((prev) =>
      prev > 0 ? prev - 1 : COMPANY_PROFILE_SLIDES.length - 1
    );
  }, []);

  const goNext = useCallback(() => {
    setActiveSlideIndex((prev) =>
      prev < COMPANY_PROFILE_SLIDES.length - 1 ? prev + 1 : 0
    );
  }, []);

  const toggleFullView = useCallback(() => {
    setIsFullView((prev) => {
      const next = !prev;
      if (next) {
        const elem = document.documentElement;
        if (elem.requestFullscreen && !document.fullscreenElement) {
          elem.requestFullscreen().catch(() => { });
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => { });
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullView(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isViewerOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullView();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isViewerOpen, goPrev, goNext, toggleFullView]);

  const openViewer = (slideIdx = 0) => {
    setActiveSlideIndex(slideIdx);
    setIsFullView(false);
    setIsViewerOpen(true);
  };

  const handleDownloadPdf = () => {
    const link = document.createElement("a");
    link.href = PDF_URL;
    link.download = PDF_FILE_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const currentSlide = COMPANY_PROFILE_SLIDES[activeSlideIndex];

  return (
    <section id="company-profile" className="px-6 py-10 relative z-10">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <motion.h2
            className="text-4xl md:text-5xl font-bold mb-4 gradient-text"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Company Profile &amp; Awareness Deck
          </motion.h2>
          <motion.p
            className="text-lg md:text-xl text-foreground max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            Explore our founding story, pan-India reach, proprietary SaaS ecosystem, and 40+ banking partnerships
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid lg:grid-cols-12 gap-8 items-stretch max-w-6xl mx-auto"
        >
          {/* Left: Deck Overview & Highlights */}
          <div className="lg:col-span-5 flex">
            <Card className="enhanced-card border border-border bg-card h-full w-full flex flex-col">
              <CardContent className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div>
                    <Badge className="bg-primary/15 text-primary border border-primary/30 mb-3">
                      Official Corporate Deck
                    </Badge>
                    <h4 className="text-xl sm:text-2xl font-bold text-foreground">
                      Inside the Awareness Deck
                    </h4>
                    <p className="text-sm sm:text-base text-muted-foreground mt-2 leading-relaxed">
                      Official corporate awareness deck featuring our founding story, Founder &amp; CEO Harpreet Singh and Co-Founder &amp; MD Abhinav Awal&apos;s vision, pan-India impact, proprietary SaaS products, and banking partnerships.
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {KEY_HIGHLIGHTS.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openViewer(0)}
                    className="rounded-xl border-border text-foreground hover:bg-muted"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Preview All 16 Slides
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Presentation Preview Card (matching reference layout in LendGrid theme) */}
          <div className="lg:col-span-7 flex">
            <Card className="enhanced-card overflow-hidden border border-border bg-card shadow-2xl h-full w-full flex flex-col">
              {/* Top Brand Banner */}
              <div className="bg-primary text-primary-foreground p-5 sm:p-6">
                <Badge
                  variant="outline"
                  className="mb-3 border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground text-xs font-medium"
                >
                  Company Profile
                </Badge>

                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-primary-foreground/15 border border-primary-foreground/20 flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-xl font-bold leading-snug text-primary-foreground">
                      F2 Fintech Company Profile &amp; Awareness Deck
                    </h3>
                    <p className="text-xs sm:text-sm text-primary-foreground/85 mt-1">
                      Trust, Transparency &amp; Technology in Financial Solutions
                    </p>
                  </div>
                </div>
              </div>

              {/* Slide 1 Cover Preview */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => openViewer(0)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openViewer(0);
                  }
                }}
                className="group relative aspect-video w-full bg-background overflow-hidden cursor-pointer"
                aria-label="Preview F2 Fintech Company Profile slides"
              >
                <img
                  src={COMPANY_PROFILE_SLIDES[0].image}
                  alt="F2 Fintech Company Profile & Awareness Deck Cover"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold shadow-lg">
                    <Maximize2 className="w-4 h-4" />
                    Click to View Presentation
                  </span>
                </div>
              </div>

              {/* Card Action Bar */}
              <CardContent className="p-4 sm:p-5 bg-card border-t border-border flex flex-wrap items-center gap-3 mt-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openViewer(0)}
                  className="flex-1 sm:flex-initial rounded-xl border-border text-foreground hover:bg-muted font-semibold"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Slides
                </Button>
                <Button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex-1 sm:flex-initial rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-md"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <span className="ml-auto text-xs text-muted-foreground hidden sm:inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  16 Slides · PDF
                </span>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>

      {/* Interactive Slide Viewer Modal */}
      <Dialog
        open={isViewerOpen}
        onOpenChange={(open) => {
          setIsViewerOpen(open);
          if (!open) {
            if (document.fullscreenElement && document.exitFullscreen) {
              document.exitFullscreen().catch(() => { });
            }
            setIsFullView(false);
          }
        }}
      >
        <DialogContent
          className={`bg-background border-border text-foreground p-0 overflow-hidden shadow-2xl flex flex-col gap-0 [&>button:last-child]:hidden ${isFullView
              ? "!left-0 !top-0 !translate-x-0 !translate-y-0 w-screen max-w-none h-screen max-h-none rounded-none border-0"
              : "max-w-5xl w-[95vw] border rounded-xl"
            }`}
        >
          <DialogHeader className="px-5 py-3.5 border-b border-border flex flex-row items-center justify-between gap-4 space-y-0 shrink-0">
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold text-foreground truncate">
                F2 Fintech Company Profile &amp; Awareness Deck
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                Slide {activeSlideIndex + 1} of {COMPANY_PROFILE_SLIDES.length} — {currentSlide.title}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleFullView}
                title={isFullView ? "Exit Full View (F)" : "Full View (F)"}
                className="border-border text-foreground hover:bg-muted rounded-lg"
              >
                {isFullView ? (
                  <>
                    <Minimize2 className="w-4 h-4 mr-1.5" />
                    Exit Full View
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 mr-1.5" />
                    Full View
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadPdf}
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg"
              >
                <Download className="w-4 h-4 mr-1.5" />
                Download PDF
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (document.fullscreenElement && document.exitFullscreen) {
                    document.exitFullscreen().catch(() => { });
                  }
                  setIsFullView(false);
                  setIsViewerOpen(false);
                }}
                aria-label="Close slide viewer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DialogHeader>

          {/* Main Slide Viewport */}
          <div
            className={`relative bg-card flex items-center justify-center w-full ${isFullView ? "flex-1 min-h-0 p-2 sm:p-4" : "aspect-video max-h-[65vh]"
              }`}
          >
            <img
              src={currentSlide.image}
              alt={`Slide ${currentSlide.slideNumber}: ${currentSlide.title}`}
              className="w-full h-full object-contain"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 border-border text-foreground hover:bg-background"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 border-border text-foreground hover:bg-background"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>

          {/* Slide Thumbnails Strip */}
          <div className="px-4 py-3 border-t border-border bg-card/60 overflow-x-auto">
            <div className="flex items-center gap-2">
              {COMPANY_PROFILE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.slideNumber}
                  type="button"
                  onClick={() => setActiveSlideIndex(idx)}
                  className={`relative shrink-0 w-20 aspect-video rounded-md overflow-hidden border-2 transition-all ${idx === activeSlideIndex
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border opacity-70 hover:opacity-100"
                    }`}
                  title={`Slide ${slide.slideNumber}: ${slide.title}`}
                >
                  <img
                    src={slide.image}
                    alt={`Thumbnail ${slide.slideNumber}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
