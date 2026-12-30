import React, { useState, useEffect, useRef, useCallback } from "react";
import styles from "./Carousel.module.css";

export interface CarouselItem {
  id: string;
  src?: string;
  alt?: string;
  caption?: string;
  children?: React.ReactNode;
}

export interface CarouselProps {
  items: CarouselItem[];
  autoPlay?: boolean;
  interval?: number;
  className?: string;
  showControls?: boolean;
  showIndicators?: boolean;
}

export function Carousel({ items, autoPlay = false, interval = 4000, className, showControls = true, showIndicators = true }: CarouselProps) {
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const goTo = useCallback((index: number) => {
    setActive(((index % items.length) + items.length) % items.length);
  }, [items.length]);

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (!autoPlay) return;
    timerRef.current = setInterval(next, interval);
    return () => clearInterval(timerRef.current);
  }, [autoPlay, interval, next]);

  if (items.length === 0) return null;

  const item = items[active];

  return (
    <div
      className={[styles.carousel, className].filter(Boolean).join(" ")}
      onMouseEnter={() => clearInterval(timerRef.current)}
      onMouseLeave={() => autoPlay && (timerRef.current = setInterval(next, interval))}
    >
      <div className={styles.stage}>
        {item.src ? (
          <img src={item.src} alt={item.alt ?? ""} className={styles.slideImg} />
        ) : (
          <div className={styles.slideContent}>{item.children}</div>
        )}
        {item.caption && <div className={styles.caption}>{item.caption}</div>}
      </div>
      {showControls && items.length > 1 && (
        <>
          <button type="button" className={styles.nav} onClick={prev} aria-label="Previous">
            ‹
          </button>
          <button type="button" className={styles.nav} onClick={next} aria-label="Next">
            ›
          </button>
        </>
      )}
      {showIndicators && items.length > 1 && (
        <div className={styles.indicators}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              className={[styles.dot, active === i ? styles.active : null].filter(Boolean).join(" ")}
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

Carousel.displayName = "Carousel";
