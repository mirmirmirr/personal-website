import { useState, useEffect, useRef } from "react";
import ExperienceCard from "./cards/ExperienceCard";
import ProjectCard from "./cards/ProjectCard";

const ROW_SIZE = 3;

export default function RenderCards({ items, type }) {
  const [selectedCard, setSelectedCard] = useState(null);
  const cardsRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (cardsRef.current && !cardsRef.current.contains(e.target)) {
        setSelectedCard(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleCardSelect = (id) => {
    setSelectedCard((prev) => (prev === id ? null : id));
  };

  return (
    <div
      ref={cardsRef}
      className="relative mb-4 flex w-full flex-col gap-4 md:h-[225px] md:flex-row"
    >
      {items.map((item) => {
        const isSelected = selectedCard === item.id;
        const hasSelection = selectedCard !== null;
        const isShrunk = hasSelection && !isSelected;

        const flexLayoutClass = isSelected
          ? "md:grow-[4] md:basis-0"
          : hasSelection
            ? "md:grow-[1] md:basis-0"
            : "md:grow-[2] md:basis-0";

        return (
          <div
            key={item.id}
            className={`w-full transition-all duration-500 ease-in-out ${flexLayoutClass}`}
          >
            {type === "experience" ? (
              <ExperienceCard
                items={item}
                isSelected={isSelected}
                isShrunk={isShrunk} // Pass it down!
                onCardSelect={() => handleCardSelect(item.id)}
              />
            ) : (
              <ProjectCard
                items={item}
                isSelected={isSelected}
                isShrunk={isShrunk} // Pass it down!
                onCardSelect={() => handleCardSelect(item.id)}
              />
            )}
          </div>
        );
      })}

      {/* Keep a short last row on the same 3-column rhythm instead of
          stretching its cards across the full width. */}
      {Array.from({ length: Math.max(0, ROW_SIZE - items.length) }, (_, i) => (
        <div
          key={`spacer-${i}`}
          aria-hidden="true"
          className={`hidden transition-all duration-500 ease-in-out md:block md:basis-0 ${
            selectedCard !== null ? "md:grow-[1]" : "md:grow-[2]"
          }`}
        />
      ))}
    </div>
  );
}
